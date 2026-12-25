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
const levelTitleTextEl = document.getElementById('levelTitleText');
const soundBtn = document.getElementById('soundBtn');
const menuBtn = document.getElementById('menuBtn');
const hubModal = document.getElementById('hub-modal');
const closeHubBtn = document.getElementById('closeHubBtn');
const hubGemsBalanceEl = document.getElementById('hubGemsBalance');
const hubSkinsBtn = document.getElementById('hubSkinsBtn');
const hubSkinsSubEl = document.getElementById('hubSkinsSub');
const hubHeroPreviewCanvas = document.getElementById('hubHeroPreview');
const hubShopBtn = document.getElementById('hubShopBtn');
const hubShopDot = document.getElementById('hubShopDot');
const hubShopSubEl = document.getElementById('hubShopSub');
const hubLevelsBtn = document.getElementById('hubLevelsBtn');
const hubLevelsSubEl = document.getElementById('hubLevelsSub');
const hubLevelsFillEl = document.getElementById('hubLevelsFill');
const hubSettingsBtn = document.getElementById('hubSettingsBtn');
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
const modalSubtitleEl = document.getElementById('modalSubtitle');
const nextLevelBtn = document.getElementById('nextLevelBtn');
const skinTrialBtn = document.getElementById('skinTrialBtn');
const skinTrialPreview = document.getElementById('skinTrialPreview');
const skinTrialTitleEl = document.getElementById('skinTrialTitle');
const skinTrialNoteEl = document.getElementById('skinTrialNote');
const skinTrialConfirm = document.getElementById('skinTrialConfirm');
const skinTrialConfirmTitle = document.getElementById('skinTrialConfirmTitle');
const skinTrialConfirmPreview = document.getElementById('skinTrialConfirmPreview');
const controlsHintEl = document.querySelector('.controls-hint');
const caughtModal = document.getElementById('caught-modal');
const continueInvisBtn = document.getElementById('continueInvisBtn');
const continueInvisLabelEl = document.getElementById('continueInvisLabel');
const restartFromCaughtBtn = document.getElementById('restartFromCaughtBtn');
const caughtShopBtn = document.getElementById('caughtShopBtn');
const shopBtn = document.getElementById('shopBtn');
const shopDot = document.getElementById('shopDot');
const skinsBtn = document.getElementById('skinsBtn');
const skinsModal = document.getElementById('skins-modal');
const closeSkinsBtn = document.getElementById('closeSkinsBtn');
const skinsGemsBalanceEl = document.getElementById('skinsGemsBalance');
const wardrobeGridEl = document.getElementById('wardrobeGrid');
const shopModal = document.getElementById('shop-modal');
const closeShopBtn = document.getElementById('closeShopBtn');
const shopGemsBalanceEl = document.getElementById('shopGemsBalance');
const shopShieldCountEl = document.getElementById('shopShieldCount');
const buyShieldShopBtn = document.getElementById('buyShieldShopBtn');
const skinsGridEl = document.getElementById('skinsGrid');
const victoryShopBtn = document.getElementById('victoryShopBtn');
const modalWalletInfoEl = document.getElementById('modalWalletInfo');
const modalWalletBalanceEl = document.getElementById('modalWalletBalance');
const buyShieldModal = document.getElementById('buy-shield-modal');
const buyShieldBalanceEl = document.getElementById('buyShieldBalance');
const buyShieldStatusEl = document.getElementById('buyShieldStatus');
const confirmBuyShieldBtn = document.getElementById('confirmBuyShieldBtn');
const cancelBuyShieldBtn = document.getElementById('cancelBuyShieldBtn');
const shieldHudBtn = document.getElementById('shieldHudBtn');
const shieldHudTextEl = document.getElementById('shieldHudText');
const shieldHudGraceEl = document.getElementById('shieldHudGrace');
const skinAbilityBtn = document.getElementById('skinAbilityBtn');
const skinAbilityIconEl = document.getElementById('skinAbilityIcon');
const skinAbilityBadgeEl = document.getElementById('skinAbilityBadge');

// 3. Размеры экрана и Canvas
const gameWrapper = canvas.parentElement;
const adPreviewGameSize = document.getElementById('ad-preview-game-size');
let W;
let H;

function resizeCanvas() {
    W = gameWrapper.clientWidth;
    H = gameWrapper.clientHeight;
    canvas.width = W * window.devicePixelRatio;
    canvas.height = H * window.devicePixelRatio;
    if (adPreviewGameSize) adPreviewGameSize.textContent = `Игра: ${W} × ${H} px`;
    if (cameraBounds) followPlayerCamera();
}
window.addEventListener('resize', resizeCanvas);

const CELL_SIZE = 64;
const WALL_DEPTH = 12;

// 4. Состояние игры
let currentLevelIndex = 0;
const initialProgress = window.YandexManager ? window.YandexManager.getLocalProgress() : {
    unlockedLevel: 0,
    cleanLevels: [],
    gemsBalance: 0,
    claimedGemLevels: [],
    ownedSkins: ['knight'],
    selectedSkin: 'knight',
    shieldCount: 0
};
let levelsResetAt = initialProgress.levelsResetAt || 0;
let unlockedLevel = Math.min(initialProgress.unlockedLevel, window.LEVELS.length - 1);
const cleanLevelsSet = new Set(initialProgress.cleanLevels);

// Экономика: копилка кристаллов, скины и щит-расходник
const SHIELD_PRICE = 10;
const SHOP_GEM_AD_REWARD = 100;
let shopGemAdStatus = '';
let ghostAdStatus = '';
const MAX_SHIELD_STOCK = 9;
const SKINS = [
    { id: 'knight', name: 'Рыцарь', price: 0, condText: 'Стартовый герой' },
    { id: 'rogue', name: 'Разбойник', price: 25, condText: 'За кристаллы' },
    { id: 'golden', name: 'Золотой Рыцарь', price: 120, condText: 'За кристаллы' },
    { id: 'mage', name: 'Маг', price: 160, condText: 'За кристаллы' },
    { id: 'ghost', name: 'Призрак', unlockWithAd: true, condText: 'Открывается за рекламу' }
];
// Ключ — индекс уровня, на котором действует пробный облик.
const SKIN_TRIALS = {
    5: { skinId: 'rogue', label: 'Попробовать Разбойника' },
    10: { skinId: 'golden', label: 'Попробовать Золотого Рыцаря' },
    15: { skinId: 'mage', label: 'Попробовать Мага' },
    20: { skinId: 'ghost', label: 'Попробовать Призрака' }
};
const SKIN_ABILITIES = {
    rogue: {
        name: 'Ускорение', duration: 3, cooldown: 8, speedMultiplier: 1.25, color: '#6ee7b7',
        icon: 'M5 9l7 7-7 7m10-14 7 7-7 7'
    },
    mage: {
        name: 'Заморозка стража', duration: 2, cooldown: 12, range: 2, color: '#a5e9ff',
        icon: 'M16 4v24M5.6 10l20.8 12M5.6 22l20.8-12M12 6l4 4 4-4m-8 20 4-4 4 4M5.5 14l5-1.3-1.3-5m13.6 16.6-1.3-5 5-1.3M5.5 18l5 1.3-1.3 5m13.6-16.6-1.3 5 5 1.3'
    },
    golden: {
        name: 'Золотой щит', cooldown: 20, color: '#fde68a',
        icon: 'M16 4l10 4v7c0 6-4 10-10 13C10 25 6 21 6 15V8l10-4zM11 16l4 4 6-7'
    },
    ghost: {
        name: 'Невидимость', duration: 2, cooldown: 8, color: '#a5f3fc',
        icon: 'M3 16Q16 1 29 16 16 31 3 16zm17 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'
    }
};
let skinAbilityReadyAt = {};

let gemsBalance = typeof initialProgress.gemsBalance === 'number' ? initialProgress.gemsBalance : 0;
const claimedGemLevelsSet = new Set(Array.isArray(initialProgress.claimedGemLevels) ? initialProgress.claimedGemLevels : []);
const ownedSkinsSet = new Set(Array.isArray(initialProgress.ownedSkins) ? initialProgress.ownedSkins : ['knight']);
ownedSkinsSet.add('knight');
let selectedSkin = (typeof initialProgress.selectedSkin === 'string' && ownedSkinsSet.has(initialProgress.selectedSkin))
    ? initialProgress.selectedSkin
    : 'knight';
let skinTrialLevel = null;
let shieldCount = typeof initialProgress.shieldCount === 'number' ? initialProgress.shieldCount : 0;
let shopAnimRaf = null;
let wasPausedBeforeHub = false;
let wasPausedBeforeShop = false;
let hubSubmenu = null;
let wasPausedBeforeSkins = false;
let wasPausedBeforeBuyShield = false;
let wasCaughtThisLevel = false;
let levelHintTimer = null;
let wasPausedBeforeLevels = false;
let isGamePaused = false;
let gameStarted = false;
let isFocusLost = false; // пауза из-за потери фокуса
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
let cameraBounds = null;

function getCameraBounds(map) {
    let left = map[0].length;
    let top = map.length;
    let right = 0;
    let bottom = 0;
    for (let row = 0; row < map.length; row++) {
        for (let col = 0; col < map[row].length; col++) {
            if (map[row][col] === 3) continue;
            left = Math.min(left, col);
            top = Math.min(top, row);
            right = Math.max(right, col + 1);
            bottom = Math.max(bottom, row + 1);
        }
    }
    return { left: left * CELL_SIZE, top: top * CELL_SIZE, right: right * CELL_SIZE, bottom: bottom * CELL_SIZE };
}

function cameraAxis(position, start, end, viewport, before, after) {
    const min = start + viewport / 2 - before;
    const max = end - viewport / 2 + after;
    // По оси, где уровень помещается в кадр, оставляем его по центру доступной области.
    return min <= max ? Math.max(min, Math.min(position, max)) : (min + max) / 2;
}

function followPlayerCamera(amount = 1) {
    const { left, top, right, bottom } = cameraBounds;
    // Небольшой запас по краям позволяет камере дольше держать героя в центре.
    const sideInset = Math.max(24, Math.min(144, Math.round(W * 0.12)));
    const verticalInset = Math.min(210, Math.round(H * 0.2));
    const topInset = Math.max(H <= 520 ? 52 : 64, verticalInset);
    const bottomInset = Math.max(24, verticalInset);
    const x = cameraAxis(player.x * CELL_SIZE, left, right, W, sideInset, sideInset);
    const y = cameraAxis(player.y * CELL_SIZE, top, bottom, H, topInset, bottomInset);
    camera.x += (x - camera.x) * amount;
    camera.y += (y - camera.y) * amount;
}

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
let shieldFromAbility = false;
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
const FULLSCREEN_AD_LEVELS = new Set([11, 25, 40, 55, 70, 85, 100]);
let showFullscreenOnVictory = false;
let rewardUsedThisLevel = false;

// =======================================================
// ЧИСТЫЙ МЕНЕДЖЕР УРОВНЕЙ
// =======================================================

function getCompletedCount() {
    const total = window.LEVELS.length;
    return claimedGemLevelsSet.has(total - 1) ? total : unlockedLevel;
}

function buildChapterStepsHtml(chapterIdx, activeLevelIdx, markActiveDone = false) {
    const startIdx = chapterIdx * 5;
    const endIdx = Math.min(startIdx + 5, window.LEVELS.length);
    let stepsHtml = '<div class="chapter-steps">';
    for (let i = startIdx; i < endIdx; i++) {
        let cls = 'chapter-step';
        if (i < getCompletedCount() || (markActiveDone && i === activeLevelIdx)) {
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
        if (i < getCompletedCount()) doneCount++;
    }
    const curChapter = chapters[chapterIdx] || { name: `Глава ${chapterIdx + 1}` };
    const stepsHtml = buildChapterStepsHtml(chapterIdx, currentLevelIndex, false);
    hudChapterBarEl.innerHTML = `<span class="chapter-hud-label">Глава ${chapterIdx + 1}<span class="chapter-hud-name">: ${curChapter.name}</span></span>${stepsHtml}<span class="chapter-count">${doneCount}/${endIdx - startIdx}</span>`;
}

function setupLevel(index) {
    if (skinTrialConfirm.open) skinTrialConfirm.close();
    currentLevelIndex = index;
    const levelData = window.LEVELS[currentLevelIndex];

    // Название уровня и центральная шкала главы
    if (levelTitleTextEl) levelTitleTextEl.textContent = levelData.name;
    if (levelTitleEl) levelTitleEl.title = `${levelData.name} · Выбор уровня`;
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

    cameraBounds = getCameraBounds(levelData.map);
    followPlayerCamera();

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
    shieldFromAbility = false;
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
            alertFlash: 0,
            frozenUntil: 0
        };
    });

    // Сброс состояния невидимости и поимки
    playerInvisible = false;
    invisibilityTimer = 0;
    invisibilityMax = 5.0;
    skinAbilityReadyAt = {};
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
    if (!isFocusLost && window.YandexManager) window.YandexManager.gameplayStart();

    // Запуск таймера
    clearInterval(timerTimer);
    levelSeconds = 0;
    updateTimerDisplay();
    timerTimer = setInterval(() => {
        if (!isGamePaused && !isFocusLost) {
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
    if (skinTrialLevel === currentLevelIndex) skinTrialLevel = null;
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

    // Копилка кристаллов: начисляем ТОЛЬКО за новые пройденные уровни
    const firstCompletion = !claimedGemLevelsSet.has(currentLevelIndex);
    showFullscreenOnVictory = firstCompletion && FULLSCREEN_AD_LEVELS.has(currentLevelIndex + 1);
    let gemsEarned = 0;
    if (firstCompletion) {
        claimedGemLevelsSet.add(currentLevelIndex);
        gemsEarned = player.gemsCollected;
        gemsBalance += gemsEarned;
    }

    persistProgress();
    updateShopDot();
    updateShieldHudButton();

    if (modalWalletInfoEl) {
        modalWalletInfoEl.textContent = gemsEarned > 0 ? `+${gemsEarned} 💎` : 'Уже получены';
    }
    if (modalWalletBalanceEl) {
        modalWalletBalanceEl.textContent = `💎 ${gemsBalance}`;
    }

    const mins = Math.floor(levelSeconds / 60).toString().padStart(2, '0');
    const secs = (levelSeconds % 60).toString().padStart(2, '0');
    document.getElementById('modalTime').textContent = `${mins}:${secs}`;

    let stars = '⭐⭐⭐';
    if (levelSeconds > 90) stars = '⭐';
    else if (levelSeconds > 45) stars = '⭐⭐';
    document.getElementById('modalStars').textContent = stars;

    // Прогресс главы (чистый, без лишних дробей и «до новой главы»)
    if (modalChapterProgressEl) {
        const chapters = window.CHAPTERS || [];
        const chapterIdx = Math.floor(currentLevelIndex / 5);
        const posInChapter = (currentLevelIndex % 5) + 1;
        const curChapter = chapters[chapterIdx] || { name: `Глава ${chapterIdx + 1}`, desc: '' };
        const nextChapter = chapters[chapterIdx + 1];
        const stepsHtml = buildChapterStepsHtml(chapterIdx, currentLevelIndex, true);
        const cleanBadge = !wasCaughtThisLevel
            ? '<div class="chapter-modal-clean">👑 Чистый проход</div>'
            : '';

        if (posInChapter === 5) {
            modalChapterProgressEl.classList.add('chapter-complete');
            const sub = nextChapter
                ? `<div class="chapter-modal-sub">Открыта: ${nextChapter.name}</div>`
                : '';
            modalChapterProgressEl.innerHTML = `<div class="chapter-modal-title">🏆 Глава ${chapterIdx + 1} «${curChapter.name}» пройдена!</div>${stepsHtml}${sub}${cleanBadge}`;
        } else {
            modalChapterProgressEl.classList.remove('chapter-complete');
            modalChapterProgressEl.innerHTML = `<div class="chapter-modal-title">Глава ${chapterIdx + 1}: «${curChapter.name}»</div>${stepsHtml}${cleanBadge}`;
        }
    }

    const isFinalLevel = currentLevelIndex === window.LEVELS.length - 1;
    modalSubtitleEl.hidden = !isFinalLevel;
    nextLevelBtn.textContent = isFinalLevel ? 'Начать с начала 🔄' : 'Следующий уровень ➔';

    const trialLevel = currentLevelIndex + 1;
    const trial = SKIN_TRIALS[trialLevel];
    skinTrialBtn.hidden = !firstCompletion || !trial || ownedSkinsSet.has(trial.skinId);
    if (!skinTrialBtn.hidden) {
        skinTrialTitleEl.textContent = `${trial.label} →`;
        skinTrialNoteEl.textContent = `Бесплатная проба на ${trialLevel + 1}-м уровне`;
        drawSkinTrialPreview(skinTrialPreview, trial.skinId, 48, 0.86);
    }
    victoryModal.style.display = 'flex';
}

function drawSkinTrialPreview(canvas, skinId, size, scale) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.height = size * dpr;
    const preview = canvas.getContext('2d');
    if (!preview) return;
    preview.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHeroSprite(preview, skinId, size / 2, size / 2, 0, -0.26, performance.now(), { scale });
}

function getOfferedSkinTrial() {
    const trial = SKIN_TRIALS[currentLevelIndex + 1];
    return !skinTrialBtn.hidden && trial && !ownedSkinsSet.has(trial.skinId) ? trial : null;
}

// Переход с экрана победы, в том числе с пробным обликом.
function advanceFromVictory(e, trySkin = false) {
    e.stopPropagation();
    e.preventDefault();
    if (isAdvActive || window.YandexManager?.isAdOpen || victoryModal.style.display !== 'flex') return;
    isAdvActive = true;
    if (skinTrialConfirm.open) skinTrialConfirm.close();
    victoryModal.style.display = 'none';

    // Фиксируем следующий уровень СРАЗУ, до асинхронного вызова рекламы
    const targetLevel = (currentLevelIndex + 1) % window.LEVELS.length;

    if (trySkin && getOfferedSkinTrial()) {
        skinTrialLevel = targetLevel;
        persistProgress();
    }
    const startNextLevel = () => {
        isAdvActive = false;
        setupLevel(targetLevel);
    };
    if (showFullscreenOnVictory && window.YandexManager) {
        window.YandexManager.showFullscreen({ onClose: startNextLevel });
    } else {
        startNextLevel();
    }
}

nextLevelBtn.onclick = e => {
    const trial = getOfferedSkinTrial();
    if (!trial) {
        advanceFromVictory(e);
        return;
    }
    if (isAdvActive || skinTrialConfirm.open || victoryModal.style.display !== 'flex') return;
    skinTrialConfirmTitle.textContent = SKINS.find(skin => skin.id === trial.skinId)?.name || trial.label;
    drawSkinTrialPreview(skinTrialConfirmPreview, trial.skinId, 132, 1.8);
    skinTrialConfirm.showModal();
};
skinTrialBtn.onclick = e => advanceFromVictory(e, true);
document.getElementById('confirmTrySkinBtn').onclick = e => advanceFromVictory(e, true);
document.getElementById('confirmSkipSkinBtn').onclick = e => advanceFromVictory(e);

function getActiveTrialSkin() {
    return skinTrialLevel === currentLevelIndex ? SKIN_TRIALS[skinTrialLevel]?.skinId || null : null;
}

function getActiveSkin() {
    return getActiveTrialSkin() || selectedSkin;
}

// =======================================================
// КОПИЛКА, МАГАЗИН СКИНОВ И ПОКУПКА ЩИТА
// =======================================================
function getEconomyProgress() {
    return {
        gemsBalance,
        claimedGemLevels: Array.from(claimedGemLevelsSet),
        ownedSkins: Array.from(ownedSkinsSet),
        selectedSkin,
        skinTrialLevel,
        shieldCount
    };
}

function persistProgress() {
    if (!window.YandexManager) return;
    window.YandexManager.saveProgress(unlockedLevel, Array.from(cleanLevelsSet), getEconomyProgress());
}

function hasAffordableNewSkin() {
    return SKINS.some(s => !ownedSkinsSet.has(s.id) && s.price > 0 && gemsBalance >= s.price);
}

function updateShopDot() {
    const canAfford = hasAffordableNewSkin();
    if (shopDot) shopDot.classList.toggle('visible', canAfford);
    if (hubShopDot) hubShopDot.classList.toggle('visible', canAfford);
}

function updateHubCardData() {
    if (hubGemsBalanceEl) hubGemsBalanceEl.textContent = `💎 ${gemsBalance}`;
    if (hubSkinsSubEl) {
        const curSkin = SKINS.find(s => s.id === getActiveSkin()) || SKINS[0];
        hubSkinsSubEl.textContent = getActiveTrialSkin()
            ? `На пробе: ${curSkin.name}`
            : `Герой: ${curSkin.name} • ${ownedSkinsSet.size} / ${SKINS.length}`;
    }
    if (hubShopSubEl) {
        hubShopSubEl.textContent = `Щитов: ${shieldCount}/${MAX_SHIELD_STOCK} • Герои и защита`;
    }
    const total = window.LEVELS.length;
    const completedCount = getCompletedCount();
    if (hubLevelsSubEl) hubLevelsSubEl.textContent = `Пройдено: ${completedCount} / ${total}`;
    if (hubLevelsFillEl) hubLevelsFillEl.style.width = `${Math.round((completedCount / Math.max(1, total)) * 100)}%`;
}

function openHubModal() {
    if (!hubModal || isAdvActive) return;
    wasPausedBeforeHub = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    showHubModal();
}

function showHubModal() {
    updateHubCardData();
    updateShopDot();
    hubModal.style.display = 'flex';
    startShopPreviewLoop();
}

function hideHubForSubmenu(modal) {
    if (!hubModal || hubModal.style.display !== 'flex') return;
    hubSubmenu = modal;
    hubModal.style.display = 'none';
}

function finishHubSubmenu(modal, returnToHub = true) {
    if (hubSubmenu !== modal) return false;
    hubSubmenu = null;
    if (returnToHub) showHubModal();
    return true;
}

function closeHubModal() {
    if (!hubModal) return;
    hubModal.style.display = 'none';
    const otherPreviewOpen =
        (shopModal && shopModal.style.display === 'flex') ||
        (skinsModal && skinsModal.style.display === 'flex');
    if (!otherPreviewOpen) stopShopPreviewLoop();
    const otherOpen =
        caughtModalShown ||
        victoryModal.style.display === 'flex' ||
        (levelsModal && levelsModal.style.display === 'flex') ||
        (settingsModal && settingsModal.style.display === 'flex') ||
        otherPreviewOpen ||
        (buyShieldModal && buyShieldModal.style.display === 'flex');
    if (!otherOpen) {
        isGamePaused = wasPausedBeforeHub;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
}

if (menuBtn) menuBtn.onclick = openHubModal;
if (closeHubBtn) closeHubBtn.onclick = closeHubModal;
if (hubModal) {
    hubModal.addEventListener('click', (e) => {
        if (e.target === hubModal) closeHubModal();
    });
}
if (hubSkinsBtn) hubSkinsBtn.onclick = openSkinsModal;
if (hubShopBtn) hubShopBtn.onclick = openShopModal;
if (hubLevelsBtn) hubLevelsBtn.onclick = openLevelsModal;
if (hubSettingsBtn) hubSettingsBtn.onclick = openSettingsModal;

function getAbilityCooldown(skin) {
    return Math.max(0, (skinAbilityReadyAt[skin] || 0) - mechanicTime);
}

function getTimedAbilityRemaining(skin) {
    const { duration, cooldown } = SKIN_ABILITIES[skin];
    return Math.max(0, getAbilityCooldown(skin) - (cooldown - duration));
}

function updateSkinAbilityButton() {
    const skin = getActiveSkin();
    const ability = SKIN_ABILITIES[skin];
    skinAbilityBtn.hidden = !ability;
    if (!ability) return;

    if (skinAbilityBtn.dataset.skin !== skin) {
        skinAbilityBtn.dataset.skin = skin;
        skinAbilityIconEl.setAttribute('d', ability.icon);
    }

    const cooldown = getAbilityCooldown(skin);
    const remaining = ability.duration ? getTimedAbilityRemaining(skin) : 0;
    const shieldUp = skin === 'golden' && shieldFromAbility && shieldActive;
    skinAbilityBtn.classList.toggle('active', remaining > 0 || shieldUp);
    skinAbilityBtn.classList.toggle('cooldown', cooldown > 0 && remaining <= 0 && !shieldUp);
    const badge = remaining > 0 ? `${Math.ceil(remaining)}с`
        : shieldUp ? '✓' : cooldown > 0 ? `${Math.ceil(cooldown)}с` : 'F';
    if (skinAbilityBadgeEl.textContent !== badge) skinAbilityBadgeEl.textContent = badge;
    const effect = ability.duration ? `${ability.duration} сек` : '1 щит';
    const status = shieldUp ? ' • щит активен' : cooldown > 0 ? ` • перезарядка: ${Math.ceil(cooldown)} сек` : '';
    const label = `${ability.name} (F) • ${effect}${status}`;
    if (skinAbilityBtn.title !== label) {
        skinAbilityBtn.title = label;
        skinAbilityBtn.setAttribute('aria-label', label);
    }
}

function freezeNearestGuard(ability) {
    let nearest = null;
    let nearestDist = Infinity;
    for (const guard of guards) {
        const distance = Math.hypot(guard.x - player.x, guard.y - player.y);
        if (distance <= ability.range && distance < nearestDist) {
            nearest = guard;
            nearestDist = distance;
        }
    }
    if (!nearest) return false;

    nearest.frozenUntil = mechanicTime + ability.duration;
    spawnSparkles(nearest.x * CELL_SIZE, nearest.y * CELL_SIZE, ability.color, 18);
    return true;
}

function tryUseSkinAbility() {
    const skin = getActiveSkin();
    const ability = SKIN_ABILITIES[skin];
    if (!ability || isAdvActive || isGamePaused || caughtModalShown || victoryModal.style.display === 'flex') return;
    if (getAbilityCooldown(skin) > 0) return;

    switch (skin) {
        case 'golden':
            if (shieldActive || shieldGrace > 0) return;
            armShield(true);
            break;
        case 'ghost':
            if (ability.duration > invisibilityTimer) {
                invisibilityTimer = ability.duration;
                invisibilityMax = ability.duration;
            }
            playerInvisible = true;
            break;
        case 'mage':
            if (!freezeNearestGuard(ability)) return;
            break;
    }

    skinAbilityReadyAt[skin] = mechanicTime + ability.cooldown;
    if (skin !== 'golden') {
        if (window.sounds) window.sounds.playOrbSound();
        spawnSparkles(player.x * CELL_SIZE, player.y * CELL_SIZE, ability.color, 20);
    }
    updateSkinAbilityButton();
}

skinAbilityBtn.onclick = (e) => {
    e.stopPropagation();
    tryUseSkinAbility();
};

function updateShieldHudButton() {
    if (!shieldHudBtn || !shieldHudTextEl) return;
    shieldHudTextEl.textContent = String(shieldCount);
    if (shieldHudGraceEl) {
        shieldHudGraceEl.hidden = shieldGrace <= 0;
        if (shieldGrace > 0) shieldHudGraceEl.textContent = `${Math.ceil(shieldGrace)}с`;
    }
    shieldHudBtn.classList.remove('active', 'has-stock', 'empty');
    if (shieldGrace > 0) {
        shieldHudBtn.classList.add('active');
        shieldHudBtn.title = `Неуязвимость (${shieldGrace.toFixed(1)}с)`;
    } else if (shieldEnabled && shieldActive) {
        shieldHudBtn.classList.add('active');
        shieldHudBtn.title = 'Щит активен';
    } else if (shieldCount > 0) {
        shieldHudBtn.classList.add('has-stock');
        shieldHudBtn.title = `Активировать щит (${shieldCount} шт.) • E`;
    } else {
        shieldHudBtn.classList.add('empty');
        shieldHudBtn.title = `Купить щит за ${SHIELD_PRICE} 💎 • E`;
    }
}

function startShopPreviewLoop() {
    stopShopPreviewLoop();
    const tick = () => {
        const shopOpen = shopModal && shopModal.style.display === 'flex';
        const skinsOpen = skinsModal && skinsModal.style.display === 'flex';
        const hubOpen = hubModal && hubModal.style.display === 'flex';
        if (!shopOpen && !skinsOpen && !hubOpen) {
            shopAnimRaf = null;
            return;
        }
        const now = performance.now();
        if (hubOpen && hubHeroPreviewCanvas) {
            const hctx = hubHeroPreviewCanvas.getContext('2d');
            if (hctx) {
                const dpr = window.devicePixelRatio || 1;
                const size = 78;
                if (hubHeroPreviewCanvas.width !== size * dpr || hubHeroPreviewCanvas.height !== size * dpr) {
                    hubHeroPreviewCanvas.width = size * dpr;
                    hubHeroPreviewCanvas.height = size * dpr;
                }
                hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                hctx.clearRect(0, 0, size, size);
                drawHeroSprite(hctx, getActiveSkin(), size / 2, size / 2 + 2, now * 0.005, Math.sin(now * 0.0014) * 0.45 - Math.PI * 0.12, now, {
                    scale: 1.32,
                    hasShield: shieldActive,
                    isInvisible: false,
                    isGrace: false
                });
            }
        }
        const previews = [];
        if (shopOpen && skinsGridEl) {
            skinsGridEl.querySelectorAll('canvas[data-skin-id]').forEach(c => previews.push(c));
        }
        if (skinsOpen && wardrobeGridEl) {
            wardrobeGridEl.querySelectorAll('canvas[data-skin-id]').forEach(c => previews.push(c));
        }
        previews.forEach(cv => {
            const pctx = cv.getContext('2d');
            if (!pctx) return;
            const dpr = window.devicePixelRatio || 1;
            const size = 68;
            if (cv.width !== size * dpr || cv.height !== size * dpr) {
                cv.width = size * dpr;
                cv.height = size * dpr;
            }
            pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            pctx.clearRect(0, 0, size, size);
            const skinId = cv.getAttribute('data-skin-id');
            const bounce = now * 0.005;
            const angle = Math.sin(now * 0.0016) * 0.45 - Math.PI * 0.12;
            drawHeroSprite(pctx, skinId, size / 2, size / 2 + 2, bounce, angle, now, {
                scale: 1.15,
                isInvisible: false,
                isGrace: false
            });
        });
        shopAnimRaf = requestAnimationFrame(tick);
    };
    shopAnimRaf = requestAnimationFrame(tick);
}

function stopShopPreviewLoop() {
    if (shopAnimRaf !== null) {
        cancelAnimationFrame(shopAnimRaf);
        shopAnimRaf = null;
    }
}

function renderSkinsIntoGrid(gridEl) {
    if (!gridEl) return;
    gridEl.innerHTML = '';

    SKINS.forEach(skin => {
        const owned = ownedSkinsSet.has(skin.id);
        const selected = !getActiveTrialSkin() && selectedSkin === skin.id;
        const ability = SKIN_ABILITIES[skin.id];
        const canBuy = !owned && !skin.unlockWithAd && gemsBalance >= skin.price;

        const card = document.createElement('div');
        card.className = 'skin-card'
            + (owned ? ' owned' : '')
            + (selected ? ' selected' : '')
            + (ability ? ' has-perk' : '');

        const preview = document.createElement('canvas');
        preview.className = 'skin-preview-canvas';
        preview.setAttribute('data-skin-id', skin.id);

        const nameEl = document.createElement('div');
        nameEl.className = 'skin-name';
        nameEl.textContent = skin.name;

        const condEl = document.createElement('div');
        condEl.className = 'skin-cond';
        condEl.textContent = owned ? 'Открыт' : (skin.unlockWithAd && ghostAdStatus) || skin.condText;
        if (skin.unlockWithAd) condEl.setAttribute('role', 'status');

        let perkEl = null;
        if (ability) {
            perkEl = document.createElement('div');
            perkEl.className = 'skin-perk-box';
            const effect = ability.duration ? `${ability.duration} сек` : '1 щит';
            const speed = ability.speedMultiplier ? `+${Math.round((ability.speedMultiplier - 1) * 100)}% • ` : '';
            perkEl.innerHTML = `<div class="skin-perk-title">✦ ${ability.name}</div><div class="skin-perk-stats"><span class="skin-perk-chip">${speed}${effect}</span></div>`;
        }

        const btn = document.createElement('button');
        btn.className = 'modal-btn skin-action-btn';
        if (selected) {
            btn.classList.add('selected-btn');
            btn.textContent = '✓ Выбран';
            btn.disabled = true;
        } else if (owned) {
            btn.classList.add('equip-btn');
            btn.textContent = 'Выбрать';
            btn.disabled = isAdvActive;
            btn.onclick = () => {
                if (isAdvActive) return;
                if (skinTrialLevel === currentLevelIndex) skinTrialLevel = null;
                selectedSkin = skin.id;
                if (window.sounds) window.sounds.playBuySound();
                persistProgress();
                renderShop();
                renderWardrobe();
            };
        } else if (skin.unlockWithAd) {
            btn.textContent = 'Смотреть рекламу';
            btn.disabled = isAdvActive;
            btn.onclick = () => watchShopRewardAd(skin);
        } else {
            btn.textContent = `Купить • ${skin.price} 💎`;
            btn.disabled = isAdvActive || !canBuy;
            btn.onclick = () => {
                if (isAdvActive || gemsBalance < skin.price || ownedSkinsSet.has(skin.id)) return;
                gemsBalance -= skin.price;
                ownedSkinsSet.add(skin.id);
                if (skinTrialLevel === currentLevelIndex) skinTrialLevel = null;
                selectedSkin = skin.id;
                if (window.sounds) window.sounds.playBuySound();
                persistProgress();
                updateShopDot();
                renderShop();
                renderWardrobe();
            };
        }

        card.appendChild(preview);
        card.appendChild(nameEl);
        card.appendChild(condEl);
        if (perkEl) card.appendChild(perkEl);
        card.appendChild(btn);
        gridEl.appendChild(card);
    });
}

function renderWardrobe() {
    if (skinsGemsBalanceEl) skinsGemsBalanceEl.textContent = gemsBalance;
    renderSkinsIntoGrid(wardrobeGridEl);
}

function renderShop() {
    if (shopGemsBalanceEl) shopGemsBalanceEl.textContent = gemsBalance;
    if (shopShieldCountEl) shopShieldCountEl.textContent = shieldCount;
    if (buyShieldShopBtn) {
        const isFull = shieldCount >= MAX_SHIELD_STOCK;
        const canAfford = gemsBalance >= SHIELD_PRICE;
        buyShieldShopBtn.disabled = isAdvActive || isFull || !canAfford;
        buyShieldShopBtn.textContent = isFull
            ? 'Максимум'
            : `Купить • ${SHIELD_PRICE} 💎`;
    }
    renderSkinsIntoGrid(skinsGridEl);
    const card = document.getElementById('shopRewardTemplate').content.cloneNode(true);
    card.querySelector('.shop-reward-amount').textContent = `+${SHOP_GEM_AD_REWARD}`;
    card.querySelector('.shop-reward-status').textContent = shopGemAdStatus;
    const button = card.querySelector('button');
    button.disabled = isAdvActive;
    button.onclick = () => watchShopRewardAd();
    skinsGridEl.appendChild(card);
}

function watchShopRewardAd(skin = null) {
    const manager = window.YandexManager;
    const shopOpen = shopModal?.style.display === 'flex';
    const wardrobeOpen = skinsModal?.style.display === 'flex';
    if (isAdvActive || manager?.isAdOpen || (!shopOpen && !(skin && wardrobeOpen))) return;
    if (skin && (!skin.unlockWithAd || ownedSkinsSet.has(skin.id))) return;

    const updateRewardStatus = message => {
        if (skin) ghostAdStatus = message;
        else shopGemAdStatus = message;
        renderShop();
        if (skin) renderWardrobe();
    };
    if (!manager) {
        updateRewardStatus('Реклама пока недоступна');
        return;
    }

    isAdvActive = true;
    updateRewardStatus('Загружаем рекламу…');
    let adFailed = false;
    manager.showRewarded({
        onRewarded: () => {
            if (skin) {
                ownedSkinsSet.add(skin.id);
                if (skinTrialLevel === currentLevelIndex) skinTrialLevel = null;
                selectedSkin = skin.id;
            } else {
                gemsBalance += SHOP_GEM_AD_REWARD;
                if (modalWalletBalanceEl) modalWalletBalanceEl.textContent = `💎 ${gemsBalance}`;
            }
            persistProgress();
            updateShopDot();
        },
        onError: () => { adFailed = true; },
        onClose: (_wasShown, rewarded) => {
            isAdvActive = false;
            if (rewarded) {
                updateRewardStatus(skin ? '' : `Начислено ${SHOP_GEM_AD_REWARD} 💎`);
            } else {
                updateRewardStatus(adFailed ? 'Реклама пока недоступна' : 'Просмотр не засчитан');
            }
        }
    });
}

function openSkinsModal() {
    if (!skinsModal || isAdvActive || skinsModal.style.display === 'flex') return;
    hideHubForSubmenu(skinsModal);
    wasPausedBeforeSkins = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    renderWardrobe();
    skinsModal.style.display = 'flex';
    startShopPreviewLoop();
}

function closeSkinsModal() {
    if (!skinsModal || isAdvActive || skinsModal.style.display !== 'flex') return;
    skinsModal.style.display = 'none';
    if (finishHubSubmenu(skinsModal)) return;

    const shopOpen = shopModal && shopModal.style.display === 'flex';
    if (!shopOpen) stopShopPreviewLoop();
    const otherOpen =
        caughtModalShown ||
        victoryModal.style.display === 'flex' ||
        (levelsModal && levelsModal.style.display === 'flex') ||
        (settingsModal && settingsModal.style.display === 'flex') ||
        shopOpen ||
        (buyShieldModal && buyShieldModal.style.display === 'flex');
    if (!otherOpen) {
        isGamePaused = wasPausedBeforeSkins;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
    updateShopDot();
}

function openShopModal() {
    if (!shopModal || isAdvActive || shopModal.style.display === 'flex') return;
    hideHubForSubmenu(shopModal);
    wasPausedBeforeShop = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    renderShop();
    shopModal.style.display = 'flex';
    startShopPreviewLoop();
}

function closeShopModal() {
    if (!shopModal || isAdvActive || shopModal.style.display !== 'flex') return;
    shopModal.style.display = 'none';
    if (finishHubSubmenu(shopModal)) {
        updateShieldHudButton();
        return;
    }

    const skinsOpen = skinsModal && skinsModal.style.display === 'flex';
    if (!skinsOpen) stopShopPreviewLoop();
    const otherOpen =
        caughtModalShown ||
        victoryModal.style.display === 'flex' ||
        (levelsModal && levelsModal.style.display === 'flex') ||
        (settingsModal && settingsModal.style.display === 'flex') ||
        skinsOpen ||
        (buyShieldModal && buyShieldModal.style.display === 'flex');
    if (!otherOpen) {
        isGamePaused = wasPausedBeforeShop;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
    updateShopDot();
    updateShieldHudButton();
}

function activateShieldFromStock() {
    if (shieldEnabled && shieldActive) return false;
    if (shieldCount <= 0) return false;
    shieldCount--;
    armShield();
    persistProgress();
    return true;
}

function armShield(fromAbility = false) {
    shieldEnabled = true;
    shieldActive = true;
    shieldFromAbility = fromAbility;
    if (window.sounds) window.sounds.playShieldActivateSound();
    spawnSparkles(player.x * CELL_SIZE, player.y * CELL_SIZE, fromAbility ? SKIN_ABILITIES.golden.color : '#38bdf8', 18);
    updateShieldHudButton();
}

function openBuyShieldModal() {
    if (!buyShieldModal || isAdvActive || isGamePaused) return;
    wasPausedBeforeBuyShield = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    const canAfford = gemsBalance >= SHIELD_PRICE;
    buyShieldBalanceEl.textContent = `💎 ${gemsBalance}`;
    buyShieldStatusEl.hidden = canAfford;
    if (confirmBuyShieldBtn) {
        confirmBuyShieldBtn.disabled = !canAfford;
        confirmBuyShieldBtn.textContent = `Купить за ${SHIELD_PRICE} 💎`;
    }
    buyShieldModal.style.display = 'flex';
}

function closeBuyShieldModal() {
    if (!buyShieldModal) return;
    buyShieldModal.style.display = 'none';
    const otherOpen =
        caughtModalShown ||
        victoryModal.style.display === 'flex' ||
        (levelsModal && levelsModal.style.display === 'flex') ||
        (settingsModal && settingsModal.style.display === 'flex') ||
        (shopModal && shopModal.style.display === 'flex');
    if (!otherOpen) {
        isGamePaused = wasPausedBeforeBuyShield;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
    updateShieldHudButton();
}

function tryUseOrBuyShield() {
    if (isAdvActive || isGamePaused) return;
    if (caughtModalShown || victoryModal.style.display === 'flex') return;
    if (shopModal && shopModal.style.display === 'flex') return;
    if (levelsModal && levelsModal.style.display === 'flex') return;
    if (settingsModal && settingsModal.style.display === 'flex') return;
    if (buyShieldModal && buyShieldModal.style.display === 'flex') return;
    if (shieldEnabled && shieldActive) return;
    if (shieldGrace > 0) return;

    if (shieldCount > 0) {
        activateShieldFromStock();
    } else {
        openBuyShieldModal();
    }
}

if (skinsBtn) skinsBtn.onclick = openSkinsModal;
if (closeSkinsBtn) closeSkinsBtn.onclick = closeSkinsModal;
if (skinsModal) {
    skinsModal.addEventListener('click', (e) => {
        if (e.target === skinsModal) closeSkinsModal();
    });
}
if (shopBtn) shopBtn.onclick = openShopModal;
if (victoryShopBtn) victoryShopBtn.onclick = openShopModal;
if (caughtShopBtn) {
    caughtShopBtn.onclick = () => {
        if (isAdvActive || window.YandexManager?.isAdOpen) return;
        openShopModal();
    };
}
if (closeShopBtn) closeShopBtn.onclick = closeShopModal;
if (shopModal) {
    shopModal.addEventListener('click', (e) => {
        if (e.target === shopModal) closeShopModal();
    });
}
if (buyShieldShopBtn) {
    buyShieldShopBtn.onclick = () => {
        if (isAdvActive || shieldCount >= MAX_SHIELD_STOCK || gemsBalance < SHIELD_PRICE) return;
        gemsBalance -= SHIELD_PRICE;
        shieldCount++;
        if (window.sounds) window.sounds.playBuySound();
        persistProgress();
        updateShopDot();
        updateShieldHudButton();
        renderShop();
    };
}
if (shieldHudBtn) {
    shieldHudBtn.onclick = (e) => {
        e.stopPropagation();
        tryUseOrBuyShield();
    };
}
if (cancelBuyShieldBtn) cancelBuyShieldBtn.onclick = closeBuyShieldModal;
if (buyShieldModal) {
    buyShieldModal.addEventListener('click', (e) => {
        if (e.target === buyShieldModal) closeBuyShieldModal();
    });
}
if (confirmBuyShieldBtn) {
    confirmBuyShieldBtn.onclick = () => {
        if (gemsBalance < SHIELD_PRICE) return;
        gemsBalance -= SHIELD_PRICE;
        shieldCount++;
        if (window.sounds) window.sounds.playBuySound();
        persistProgress();
        updateShopDot();
        closeBuyShieldModal();
        activateShieldFromStock();
    };
}

// Рестарт текущего уровня
restartBtn.onclick = function() {
    if (isAdvActive || window.YandexManager?.isAdOpen) return;
    setupLevel(currentLevelIndex);
};

// Звук
const SVG_SOUND_ON = '<svg class="hud-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/></svg>';
const SVG_SOUND_OFF = '<svg class="hud-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

function updateSoundButtonsUI(isEnabled) {
    if (soundBtn) soundBtn.innerHTML = isEnabled ? SVG_SOUND_ON : SVG_SOUND_OFF;
    if (settingsSoundBtn) settingsSoundBtn.textContent = isEnabled ? '🔊 Звук: Вкл' : '🔇 Звук: Выкл';
}
if (soundBtn) updateSoundButtonsUI(window.sounds ? window.sounds.enabled : true);

if (soundBtn) {
    soundBtn.onclick = function() {
        if (window.sounds) {
            updateSoundButtonsUI(window.sounds.toggle());
        }
    };
}

// Настройки и сброс прогресса
let resetConfirmTimer = null;
let resetConfirmArmed = false;

function resetConfirmState() {
    resetConfirmArmed = false;
    if (resetConfirmTimer) {
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = null;
    }
    if (resetProgressBtn) resetProgressBtn.textContent = '🗑️ Сбросить прогресс уровней';
}

function openSettingsModal() {
    if (!settingsModal || isAdvActive || settingsModal.style.display === 'flex') return;
    hideHubForSubmenu(settingsModal);
    wasPausedBeforeLevels = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    if (window.sounds) updateSoundButtonsUI(window.sounds.enabled);
    resetConfirmState();
    settingsModal.style.display = 'flex';
}

function closeSettingsModal() {
    if (!settingsModal || settingsModal.style.display !== 'flex') return;
    settingsModal.style.display = 'none';
    resetConfirmState();
    if (finishHubSubmenu(settingsModal)) return;
    if (!caughtModalShown && victoryModal.style.display !== 'flex' && (!levelsModal || levelsModal.style.display !== 'flex') && (!shopModal || shopModal.style.display !== 'flex') && (!buyShieldModal || buyShieldModal.style.display !== 'flex')) {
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
            resetProgressBtn.textContent = '⚠️ Нажмите ещё раз для сброса уровней';
            resetConfirmTimer = setTimeout(resetConfirmState, 3500);
            return;
        }
        resetConfirmState();
        unlockedLevel = 0;
        cleanLevelsSet.clear();
        claimedGemLevelsSet.clear();
        skinTrialLevel = null;
        if (window.YandexManager) {
            levelsResetAt = window.YandexManager.resetProgress(getEconomyProgress()).levelsResetAt;
        }
        updateShopDot();
        updateShieldHudButton();
        if (settingsModal) settingsModal.style.display = 'none';
        finishHubSubmenu(settingsModal, false);
        setupLevel(0);
    };
}

// Меню выбора уровней (по главам с короной «Чистый проход»)
function renderLevelsGrid() {
    if (!levelsGrid) return;
    levelsGrid.innerHTML = '';

    const completedCount = getCompletedCount();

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
                    closeLevelsModal(false);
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
    if (!levelsModal || isAdvActive || levelsModal.style.display === 'flex') return;
    hideHubForSubmenu(levelsModal);
    wasPausedBeforeLevels = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    renderLevelsGrid();
    levelsModal.style.display = 'flex';
}

function closeLevelsModal(returnToHub = true) {
    if (!levelsModal || levelsModal.style.display !== 'flex') return;
    levelsModal.style.display = 'none';
    if (finishHubSubmenu(levelsModal, returnToHub)) return;
    if (!caughtModalShown && victoryModal.style.display !== 'flex') {
        isGamePaused = wasPausedBeforeLevels;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
}

if (levelsBtn) levelsBtn.onclick = openLevelsModal;
if (levelTitleEl) levelTitleEl.onclick = openLevelsModal;
if (hudChapterBarEl) hudChapterBarEl.onclick = openLevelsModal;
if (closeLevelsBtn) closeLevelsBtn.onclick = () => closeLevelsModal();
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
    shieldFromAbility = false;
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

    if (rewardUsedThisLevel) {
        continueInvisBtn.disabled = true;
        if (continueInvisLabelEl) continueInvisLabelEl.textContent = 'Невидимость использована';
        continueInvisBtn.style.opacity = '0.5';
    } else {
        continueInvisBtn.disabled = false;
        if (continueInvisLabelEl) continueInvisLabelEl.textContent = 'Продолжить';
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
}

// Кнопка «Продолжить с невидимостью» (добровольный просмотр rewarded-рекламы)
if (continueInvisBtn) {
    continueInvisBtn.onclick = function() {
        if (!caughtModalShown || rewardUsedThisLevel || isAdvActive || window.YandexManager?.isAdOpen) return;

        if (!window.YandexManager) {
            if (continueInvisLabelEl) continueInvisLabelEl.textContent = 'Реклама недоступна';
            continueInvisBtn.disabled = true;
            return;
        }

        isAdvActive = true;
        continueInvisBtn.disabled = true;
        if (restartFromCaughtBtn) restartFromCaughtBtn.disabled = true;
        if (caughtShopBtn) caughtShopBtn.disabled = true;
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
                if (restartFromCaughtBtn) restartFromCaughtBtn.disabled = false;
                if (caughtShopBtn) caughtShopBtn.disabled = false;
                if (rewarded) {
                    caughtModalShown = false;
                    if (caughtModal) caughtModal.style.display = 'none';
                    isGamePaused = false;
                    if (!isFocusLost) window.YandexManager.gameplayStart();
                    if (window.sounds) window.sounds.playInvisSound();
                } else {
                    // Награда не получена — остаёмся в модальном окне паузы, игру не запускаем
                    isGamePaused = true;
                    continueInvisBtn.disabled = rewardUsedThisLevel || adError === 'SDK_UNAVAILABLE';
                    if (adError === 'SDK_UNAVAILABLE' && continueInvisLabelEl) {
                        continueInvisLabelEl.textContent = 'Реклама недоступна';
                    }
                }
            }
        });
    };
}

// Кнопка «Начать уровень заново»
if (restartFromCaughtBtn) {
    restartFromCaughtBtn.onclick = function() {
        if (isAdvActive || window.YandexManager?.isAdOpen) return;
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
    if (!gameStarted) return;
    keys[e.code] = true;
    keys[e.key.toLowerCase()] = true;
    if (window.sounds) window.sounds.init();
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyE') {
        tryUseOrBuyShield();
    } else if (e.code === 'KeyF') {
        tryUseSkinAbility();
    }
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
    isFocusLost = true;
    if (window.sounds) window.sounds.setFocusMuted(true);
    if (window.YandexManager) window.YandexManager.gameplayStop();
}

function onAppFocus() {
    if (document.hidden) return;
    isFocusLost = false;
    if (isAdvActive || (window.YandexManager && window.YandexManager.isAdOpen)) return;
    if (window.sounds) window.sounds.setFocusMuted(false);
    if (gameStarted && !isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
}

window.addEventListener('blur', onAppBlur);
window.addEventListener('focus', onAppFocus);
// Событие focus приходит не всегда (iframe, реклама), поэтому снимаем паузу и по нажатию
for (const type of ['pointerdown', 'keydown']) {
    window.addEventListener(type, () => { if (isFocusLost) onAppFocus(); }, true);
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) onAppBlur();
    else onAppFocus();
});

// =======================================================
// ОБНОВЛЕНИЕ ЛОГИКИ (UPDATE)
// =======================================================
let lastFrameTime = performance.now();

function moveGuard(guard, dt) {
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
}

function update(dt) {
    if (isGamePaused || isFocusLost) return;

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

    const sprintTime = getActiveSkin() === 'rogue' ? Math.min(dt, getTimedAbilityRemaining('rogue')) : 0;
    const step = player.speed * (dt + sprintTime * (SKIN_ABILITIES.rogue.speedMultiplier - 1));
    const nx = player.x + dx * step;
    const ny = player.y + dy * step;

    if (!isCollidingWithWall(nx, player.y, player.radius)) player.x = nx;
    if (!isCollidingWithWall(player.x, ny, player.radius)) player.y = ny;

    if (portalReveal) {
        // камера остаётся на игроке (без резких «заглядываний» в сторону портала); эффект рисуется на самом портале
        portalReveal.t += dt;
        if (portalReveal.t > 5.2) portalReveal = null;
    }
    updateIdleHint(dt);
    followPlayerCamera(dt * 9);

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
        const moveTime = Math.min(dt, Math.max(0, mechanicTime - guard.frozenUntil));
        if (moveTime > 0) moveGuard(guard, moveTime);

        // Мигание тревоги затухает
        if (guard.alertFlash > 0) guard.alertFlash -= dt * 3;

        // Замороженный страж безопасен и при касании, и в луче.
        if (guard.frozenUntil > mechanicTime) continue;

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
// Варианты камня рисуются один раз и используются на всех уровнях.
const dungeonTiles = { floor: [], wall: [], wallFace: [] };

function paintStoneBlock(c, x, y, w, h, random, wall) {
    const tone = (wall ? 30 : 15) + random() * (wall ? 8 : 4);
    const stone = c.createLinearGradient(x, y, x + w * 0.6, y + h);
    stone.addColorStop(0, `hsl(215 21% ${tone + 5}%)`);
    stone.addColorStop(0.43, `hsl(216 23% ${tone}%)`);
    stone.addColorStop(1, `hsl(220 25% ${tone - 4}%)`);
    const chip = 1 + random() * 2.3;
    c.beginPath();
    c.moveTo(x + chip, y);
    c.lineTo(x + w - 2, y);
    c.lineTo(x + w, y + 2);
    c.lineTo(x + w - 1, y + h - chip);
    c.lineTo(x + w - chip - 1, y + h);
    c.lineTo(x + 2, y + h - 0.5);
    c.lineTo(x, y + h - 2.5);
    c.lineTo(x + 0.5, y + chip);
    c.closePath();
    c.fillStyle = stone;
    c.fill();
    c.strokeStyle = wall ? 'rgba(186, 202, 220, 0.16)' : 'rgba(140, 157, 180, 0.09)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x + 1.5, y + h * 0.65);
    c.lineTo(x + 1.5, y + chip);
    c.lineTo(x + chip, y + 0.7);
    c.lineTo(x + w - 2, y + 0.7);
    c.stroke();

    // Мелкие сколы и вкрапления держим в пределах плиты.
    for (let i = 0; i < (wall ? 22 : 16); i++) {
        const fx = x + 3 + random() * Math.max(0, w - 6);
        const fy = y + 3 + random() * (h - 6);
        c.fillStyle = i % 3 === 0 ? 'rgba(193, 207, 224, 0.09)' : 'rgba(5, 9, 16, 0.19)';
        c.fillRect(fx, fy, 0.6 + random() * 1.8, 0.7 + random());
    }
    if (w > 22 && random() < (wall ? 0.35 : 0.45)) {
        const cut = x + w * (0.35 + random() * 0.3);
        c.strokeStyle = 'rgba(4, 8, 15, 0.34)';
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(cut, y + h - 1);
        c.lineTo(cut - 2, y + h * 0.67);
        c.lineTo(cut + 2, y + h * 0.48);
        c.lineTo(cut + 1, y + h * 0.30);
        c.stroke();
    }
}

function makeDungeonTile(kind, variant) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = CELL_SIZE;
    const c = tile.getContext('2d');
    const wall = kind !== 'floor';
    let seed = variant + (wall ? 47 : 17);
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };

    c.fillStyle = wall ? '#171f2d' : '#0c131e';
    c.fillRect(0, 0, CELL_SIZE, CELL_SIZE);

    const rows = wall ? [0, 18, 36, kind === 'wallFace' ? CELL_SIZE - WALL_DEPTH : CELL_SIZE] : [0, 31, CELL_SIZE];
    for (let row = 0; row < rows.length - 1; row++) {
        const top = rows[row] + 1;
        const height = rows[row + 1] - top - 0.8;
        const seam = row % 2 ? 15 + Math.floor(random() * 13) : 31 + Math.floor(random() * 14);
        paintStoneBlock(c, 0.7, top, seam - 1.3, height, random, wall);
        paintStoneBlock(c, seam + 0.7, top, CELL_SIZE - seam - 1.4, height, random, wall);
    }
    if (kind === 'wallFace') {
        const edgeY = CELL_SIZE - WALL_DEPTH;
        const face = c.createLinearGradient(0, edgeY, 0, CELL_SIZE);
        face.addColorStop(0, '#283346');
        face.addColorStop(1, '#141d2b');
        c.fillStyle = face;
        c.fillRect(0, edgeY, CELL_SIZE, WALL_DEPTH);
        c.fillStyle = '#566579';
        c.fillRect(0, edgeY, CELL_SIZE, 1);
        c.fillStyle = '#0a111d';
        c.fillRect(0, CELL_SIZE - 1.5, CELL_SIZE, 1.5);
        c.fillRect(19 + 2 * variant, edgeY + 2, 1, WALL_DEPTH - 3);
    }
    return tile;
}

function getDungeonTile(kind, x, y) {
    const hash = Math.imul(x + 19, 374761393) ^ Math.imul(y + 31, 668265263);
    const variant = (hash ^ (hash >>> 13)) & 7;
    const tiles = dungeonTiles[kind];
    if (!tiles[variant]) tiles[variant] = makeDungeonTile(kind, variant);
    return tiles[variant];
}

function drawFloor(x, y) {
    ctx.drawImage(getDungeonTile('floor', x, y), x * CELL_SIZE, y * CELL_SIZE);
}

function drawWall(x, y, curMap) {
    const px = x * CELL_SIZE;
    const py = y * CELL_SIZE;
    const exposedFace = curMap[y + 1]?.[x] !== 1;
    ctx.drawImage(getDungeonTile(exposedFace ? 'wallFace' : 'wall', x, y), px, py);
    // Тонкая окантовка лишь по открытому краю кладки.
    ctx.fillStyle = 'rgba(151, 177, 206, 0.24)';
    if (curMap[y - 1]?.[x] !== 1) ctx.fillRect(px, py, CELL_SIZE, 1.5);
    if (curMap[y][x - 1] !== 1) ctx.fillRect(px, py, 1.5, CELL_SIZE);
}

function drawTorch(x, y, time) {
    const px = (x + 0.5) * CELL_SIZE;
    const py = (y + 0.5) * CELL_SIZE;
    const phase = time * 11 + x * 1.7 + y * 2.3;
    const flicker = Math.sin(phase) * 1.7 + Math.sin(phase * 1.8) * 0.8;
    const radius = 98 + flicker * 2;

    const glow = ctx.createRadialGradient(px, py - 7, 1, px, py - 7, radius);
    glow.addColorStop(0, 'rgba(255, 182, 75, 0.43)');
    glow.addColorStop(0.26, 'rgba(250, 151, 50, 0.22)');
    glow.addColorStop(0.65, 'rgba(255, 119, 31, 0.08)');
    glow.addColorStop(1, 'rgba(255, 119, 31, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - radius, py - 7 - radius, radius * 2, radius * 2);

    ctx.save();
    ctx.translate(px, py);
    // Кованая настенная пластина и чаша.
    ctx.beginPath();
    ctx.ellipse(0, 5, 8, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#14151b';
    ctx.fill();
    ctx.strokeStyle = '#776350';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#bc9465';
    ctx.fillRect(-1, 12, 2, 2);
    ctx.beginPath();
    ctx.moveTo(-10, -1);
    ctx.lineTo(10, -1);
    ctx.lineTo(5, 5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fillStyle = '#523c31';
    ctx.fill();
    ctx.strokeStyle = '#c58b50';
    ctx.stroke();

    const flame = ctx.createLinearGradient(0, -22, 0, 1);
    flame.addColorStop(0, '#ffe19a');
    flame.addColorStop(0.6, '#ff9b35');
    flame.addColorStop(1, '#e55324');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-10, -2, -8, -10, -4 + flicker, -13);
    ctx.quadraticCurveTo(1, -15, flicker, -23);
    ctx.bezierCurveTo(10, -15, 12, -3, 0, 0);
    ctx.fillStyle = flame;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.quadraticCurveTo(-5, -3, flicker * 0.5, -13);
    ctx.quadraticCurveTo(7, -4, 0, -1);
    ctx.fillStyle = '#fff1b6';
    ctx.fill();

    // Искры поднимаются независимо у каждого факела.
    for (let i = 0; i < 3; i++) {
        const rise = (time * (0.72 + i * 0.08) + x * 0.17 + y * 0.13 + i / 3) % 1;
        ctx.globalAlpha = (1 - rise) * 0.72;
        ctx.fillStyle = '#ffc279';
        ctx.fillRect(Math.sin(phase * 0.23 + i * 2) * (2 + rise * 9), -17 - rise * 23, 1.6, 1.8);
    }
    ctx.restore();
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

// Отрисовка героя по выбранному скину (используется и в игре, и в превью магазина)
// Щит вытянут по направлению взгляда героя (вдоль +X).
const HERO_SHIELD_EDGE = new Path2D('M-10 -9 Q-6 -10 0 -10 Q9 -9 15 0 Q9 9 0 10 Q-6 10 -10 9 Q-8 0 -10 -9Z');
const HERO_SHIELD_FACE = new Path2D('M-7 -7 Q-3 -8 1 -7.5 Q7 -7 11.5 0 Q7 7 1 7.5 Q-3 8 -7 7 Q-5.5 0 -7 -7Z');

function drawHeroShield(c, bounce, timeNow, active, gilded = false, mount = {}) {
    const { x = 5, y = -18, angle = 0, scale = 1 } = mount;
    c.save();
    c.translate(x, y);
    c.rotate(angle - 0.16 + Math.sin(bounce) * 0.055);
    if (scale !== 1) c.scale(scale, scale);

    // Окантовка с тёмным внешним контуром.
    const rim = c.createLinearGradient(-6, -10, 9, 10);
    rim.addColorStop(0, active || gilded ? '#fff1bd' : '#cbd5e1');
    rim.addColorStop(0.5, active || gilded ? '#d99a36' : '#879bb4');
    rim.addColorStop(1, active || gilded ? '#845125' : '#3d4e66');
    c.lineJoin = 'round';
    c.lineWidth = 2.7;
    c.strokeStyle = '#0b1220';
    c.stroke(HERO_SHIELD_EDGE);
    c.fillStyle = rim;
    c.fill(HERO_SHIELD_EDGE);

    const enamel = c.createLinearGradient(-5, -7, 8, 8);
    enamel.addColorStop(0, active ? '#38bdf8' : '#40658b');
    enamel.addColorStop(0.48, active ? '#155cc3' : '#253d63');
    enamel.addColorStop(1, '#102143');
    c.fillStyle = enamel;
    c.fill(HERO_SHIELD_FACE);
    c.strokeStyle = active ? '#bae6fd' : '#627b99';
    c.lineWidth = 0.75;
    c.stroke(HERO_SHIELD_FACE);

    // Центральный кристалл и светлая грань.
    if (active) {
        c.shadowColor = '#38bdf8';
        c.shadowBlur = 6 + Math.sin(timeNow * 0.006) * 2;
    }
    c.beginPath();
    c.moveTo(-4.5, 0);
    c.lineTo(0.5, -4.2);
    c.lineTo(6, 0);
    c.lineTo(0.5, 4.2);
    c.closePath();
    c.fillStyle = active ? '#7dd3fc' : '#8ca6bf';
    c.fill();
    c.shadowBlur = 0;
    c.beginPath();
    c.moveTo(-4.5, 0);
    c.lineTo(0.5, -4.2);
    c.lineTo(0.5, 0);
    c.closePath();
    c.fillStyle = active ? '#ecfeff' : '#cbd5e1';
    c.fill();

    c.beginPath();
    c.arc(-6.5, -7.4, 1.1, 0, Math.PI * 2);
    c.moveTo(-5.4, 7.4);
    c.arc(-6.5, 7.4, 1.1, 0, Math.PI * 2);
    c.fillStyle = active || gilded ? '#fff0ba' : '#dbeafe';
    c.fill();
    c.restore();
}

const mageSprite = new Image();
mageSprite.src = 'frontend/img/mage.png?v=91';

function drawHeroSprite(c, skinId, px, py, bounce, angle, timeNow, opts = {}) {
    const scale = opts.scale || 1;
    const isInvis = Boolean(opts.isInvisible);
    const isGrace = Boolean(opts.isGrace);
    const hasShield = Boolean(opts.hasShield);
    const skin = skinId || 'knight';
    const b = Math.abs(Math.sin(bounce)) * 3.5;

    c.save();
    c.translate(px, py - b * (opts.inGame ? 1 : 0.6));
    if (scale !== 1) c.scale(scale, scale);

    // 1. Тень под героем
    c.save();
    c.beginPath();
    c.ellipse(0, b * (opts.inGame ? 1 : 0.6) + 6, 16, 9, 0, 0, Math.PI * 2);
    c.fillStyle = (isInvis || skin === 'ghost') ? 'rgba(56, 189, 248, 0.24)' : 'rgba(0, 0, 0, 0.45)';
    c.fill();
    c.restore();

    // 2. Прозрачность (невидимость, неуязвимость или облик Призрака)
    if (isInvis) {
        c.globalAlpha = 0.35 + Math.abs(Math.sin(timeNow * 0.005)) * 0.25;
    } else if (isGrace) {
        c.globalAlpha = 0.45 + Math.abs(Math.sin(timeNow * 0.02)) * 0.4;
    } else if (skin === 'ghost') {
        c.globalAlpha = 0.78 + Math.sin(timeNow * 0.004) * 0.1;
    }

    if (skin === 'mage' && mageSprite.naturalWidth > 0) {
        c.save();
        if (Math.cos(angle) < 0) c.scale(-1, 1);
        c.drawImage(mageSprite, -17.5, -31, 35, 46);
        if (hasShield) {
            drawHeroShield(c, bounce, timeNow, true, false, { x: 16, y: 4, angle: Math.PI / 2, scale: 0.8 });
        }
        c.restore();
        c.restore();
        return;
    }

    // 3. Поворот в сторону движения
    c.rotate(angle);

    // === СКИН: ПРИЗРАК ===
    if (skin === 'ghost') {
        const t = timeNow * 0.005;
        const w1 = Math.sin(t * 1.1) * 3.2;
        const w2 = Math.cos(t * 1.45) * 3.5;
        const w3 = Math.sin(t * 0.9 + 1.4) * 3.0;

        // Внешняя спектральная аура
        const aura = c.createRadialGradient(0, 0, 4, -2, 0, 22);
        aura.addColorStop(0, 'rgba(103, 232, 249, 0.35)');
        aura.addColorStop(0.6, 'rgba(14, 165, 233, 0.16)');
        aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
        c.beginPath();
        c.arc(-2, 0, 22, 0, Math.PI * 2);
        c.fillStyle = aura;
        c.fill();

        // Дрейфующие огоньки душ позади
        [
            { x: -19 + w2 * 0.5, y: -7 + w1 * 0.4, r: 2.1, a: 0.55 + Math.sin(t * 2) * 0.2 },
            { x: -24 + w1 * 0.5, y: 1 + w3 * 0.4, r: 1.7, a: 0.45 + Math.cos(t * 2.3) * 0.2 },
            { x: -17 + w3 * 0.4, y: 8 - w2 * 0.3, r: 2.0, a: 0.5 + Math.sin(t * 1.7 + 1) * 0.2 }
        ].forEach(sp => {
            c.save();
            c.globalAlpha *= sp.a;
            c.fillStyle = '#a5f3fc';
            c.shadowColor = '#22d3ee';
            c.shadowBlur = 8;
            c.beginPath();
            c.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            c.fill();
            c.restore();
        });

        // Парящие призрачные ладони по бокам
        [-1, 1].forEach(side => {
            const hy = side * (12.5 + Math.sin(t + side) * 1.3);
            const hx = 6 + Math.cos(t * 1.2 + side) * 1.5;
            c.save();
            c.translate(hx, hy);
            c.rotate(side * -0.25);
            c.beginPath();
            c.ellipse(0, 0, 5.2, 3.2, 0, 0, Math.PI * 2);
            c.fillStyle = 'rgba(165, 243, 252, 0.85)';
            c.shadowColor = '#22d3ee';
            c.shadowBlur = 7;
            c.fill();
            // Когти-лучи
            c.strokeStyle = '#ecfeff';
            c.lineWidth = 1.2;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(3, -1.6); c.lineTo(6.5, -2.4);
            c.moveTo(4, 0); c.lineTo(7.5, 0);
            c.moveTo(3, 1.6); c.lineTo(6.5, 2.4);
            c.stroke();
            c.restore();
        });

        // Рваный дымчатый плащ (3 развевающихся хвоста)
        const bodyGrad = c.createLinearGradient(12, 0, -24, 0);
        bodyGrad.addColorStop(0, '#ecfeff');
        bodyGrad.addColorStop(0.28, '#67e8f9');
        bodyGrad.addColorStop(0.65, 'rgba(6, 182, 212, 0.72)');
        bodyGrad.addColorStop(1, 'rgba(8, 145, 178, 0.08)');
        c.beginPath();
        c.moveTo(11, -7.5);
        c.quadraticCurveTo(15, 0, 11, 7.5);
        c.quadraticCurveTo(3, 12.5, -6, 10.5);
        c.quadraticCurveTo(-15, 11 + w1 * 0.6, -21, 7.5 + w1); // правый хвост
        c.quadraticCurveTo(-15, 4, -14, 2 + w2 * 0.5);
        c.quadraticCurveTo(-20, 0.5 + w2 * 0.7, -25, w2); // центральный длинный хвост
        c.quadraticCurveTo(-19, -2.5, -14, -3 + w3 * 0.5);
        c.quadraticCurveTo(-16, -6, -21, -7.5 + w3); // левый хвост
        c.quadraticCurveTo(-14, -11, -6, -10.5);
        c.quadraticCurveTo(3, -12.5, 11, -7.5);
        c.closePath();
        c.fillStyle = bodyGrad;
        c.shadowColor = '#22d3ee';
        c.shadowBlur = 10;
        c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = 'rgba(207, 250, 254, 0.8)';
        c.lineWidth = 1.25;
        c.stroke();

        // Тёмный капюшон/глубина внутри
        c.beginPath();
        c.ellipse(5, 0, 6.2, 7.2, 0, 0, Math.PI * 2);
        c.fillStyle = '#083344';
        c.fill();
        c.strokeStyle = '#67e8f9';
        c.lineWidth = 1.3;
        c.stroke();

        // Острый край капюшона сверху
        c.beginPath();
        c.moveTo(-1, -8.5);
        c.quadraticCurveTo(-9, -4, -11, 0);
        c.quadraticCurveTo(-9, 4, -1, 8.5);
        c.quadraticCurveTo(3, 0, -1, -8.5);
        c.closePath();
        c.fillStyle = '#0e7490';
        c.fill();

        // Выразительные светящиеся глаза
        [-1, 1].forEach(side => {
            c.save();
            c.translate(5.6, side * 3.1);
            c.rotate(side * -0.25);
            c.fillStyle = '#ecfeff';
            c.shadowColor = '#22d3ee';
            c.shadowBlur = 9;
            c.beginPath();
            c.ellipse(0, 0, 2.7, 1.5, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
        });

        if (hasShield) drawHeroShield(c, bounce, timeNow, true);
        c.restore();
        return;
    }

    // === СКИН: РАЗБОЙНИК ===
    if (skin === 'rogue') {
        const capeWave = Math.sin(bounce * 1.6) * 3;
        // Плащ
        c.beginPath();
        c.moveTo(-5, -10);
        c.quadraticCurveTo(-20 + capeWave, 0, -5, 10);
        c.closePath();
        c.fillStyle = isInvis ? '#0284c7' : '#064e3b';
        c.fill();
        c.strokeStyle = isInvis ? '#38bdf8' : '#10b981';
        c.lineWidth = 1.2;
        c.stroke();

        // Два кинжала по бокам
        [-1, 1].forEach(side => {
            c.save();
            c.translate(4, side * 12);
            c.rotate(side * -0.18);
            c.beginPath();
            c.moveTo(-2, -1.8);
            c.lineTo(13, 0);
            c.lineTo(-2, 1.8);
            c.closePath();
            c.fillStyle = isInvis ? '#bae6fd' : '#e2e8f0';
            c.fill();
            c.strokeStyle = '#334155';
            c.lineWidth = 0.8;
            c.stroke();
            c.fillStyle = '#0f172a';
            c.fillRect(-5, -1.4, 3, 2.8);
            c.restore();
        });

        // Капюшон
        const hoodGrad = c.createRadialGradient(-2, 0, 2, 0, 0, 12);
        hoodGrad.addColorStop(0, isInvis ? '#7dd3fc' : '#047857');
        hoodGrad.addColorStop(0.75, isInvis ? '#0369a1' : '#065f46');
        hoodGrad.addColorStop(1, '#022c22');
        c.beginPath();
        c.moveTo(-12, 0);
        c.quadraticCurveTo(-6, -12, 9, -8);
        c.lineTo(12, 0);
        c.lineTo(9, 8);
        c.quadraticCurveTo(-6, 12, -12, 0);
        c.closePath();
        c.fillStyle = hoodGrad;
        c.fill();
        c.strokeStyle = isInvis ? '#bae6fd' : '#022c22';
        c.lineWidth = 1.6;
        c.stroke();

        // Тёмное лицо и блестящие глаза
        c.beginPath();
        c.ellipse(6, 0, 4, 5.5, 0, 0, Math.PI * 2);
        c.fillStyle = '#0f172a';
        c.fill();
        c.fillStyle = '#34d399';
        c.beginPath();
        c.arc(7, -2.5, 1.1, 0, Math.PI * 2);
        c.arc(7, 2.5, 1.1, 0, Math.PI * 2);
        c.fill();
        if (hasShield) drawHeroShield(c, bounce, timeNow, true);
        c.restore();
        return;
    }

    // === СКИНЫ: РЫЦАРЬ / ЗОЛОТОЙ РЫЦАРЬ ===
    const isGold = skin === 'golden' && !isInvis;
    const isBlueGhost = isInvis;

    // 4. Развевающийся плащ
    const capeWave = Math.sin(bounce * 1.5) * 3;
    c.beginPath();
    c.moveTo(-6, -9);
    c.quadraticCurveTo(-19 + capeWave, 0, -6, 9);
    c.closePath();
    c.fillStyle = isBlueGhost ? '#0284c7' : (isGold ? '#1d4ed8' : '#991b1b');
    c.fill();
    c.strokeStyle = isBlueGhost ? '#38bdf8' : (isGold ? '#fbbf24' : '#7f1d1d');
    c.lineWidth = 1.2;
    c.stroke();

    // 5. Наплечники
    [-1, 1].forEach(side => {
        const y0 = side < 0 ? -15 : 7;
        const y1 = side < 0 ? -7 : 15;
        const pGrad = c.createLinearGradient(-4, y0, 6, y1);
        if (isBlueGhost) {
            pGrad.addColorStop(0, '#bae6fd');
            pGrad.addColorStop(0.5, '#38bdf8');
            pGrad.addColorStop(1, '#0369a1');
        } else if (isGold) {
            pGrad.addColorStop(0, '#fef9c3');
            pGrad.addColorStop(0.5, '#f59e0b');
            pGrad.addColorStop(1, '#92400e');
        } else {
            pGrad.addColorStop(0, '#f1f5f9');
            pGrad.addColorStop(0.5, '#64748b');
            pGrad.addColorStop(1, '#334155');
        }
        c.beginPath();
        c.ellipse(0, side * 12, 6.5, 4.5, side * 0.2, 0, Math.PI * 2);
        c.fillStyle = pGrad;
        c.fill();
        c.strokeStyle = isBlueGhost ? '#7dd3fc' : (isGold ? '#78350f' : '#1e293b');
        c.lineWidth = 1.2;
        c.stroke();
    });

    // 7. Меч (в правой руке)
    c.save();
    c.translate(3, 13);
    const bladeGrad = c.createLinearGradient(0, -2, 23, 2);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.4, isBlueGhost ? '#7dd3fc' : (isGold ? '#fef08a' : '#cbd5e1'));
    bladeGrad.addColorStop(1, isBlueGhost ? '#0284c7' : (isGold ? '#f59e0b' : '#64748b'));
    c.beginPath();
    c.moveTo(-1, -2.2);
    c.lineTo(20, -1.3);
    c.lineTo(25, 0);
    c.lineTo(20, 1.3);
    c.lineTo(-1, 2.2);
    c.closePath();
    c.fillStyle = bladeGrad;
    c.fill();
    c.strokeStyle = isBlueGhost ? '#bae6fd' : (isGold ? '#b45309' : '#475569');
    c.lineWidth = 0.8;
    c.stroke();
    c.fillStyle = isBlueGhost ? '#7dd3fc' : '#fbbf24';
    c.fillRect(-2, -6, 2.8, 12);
    c.strokeStyle = isBlueGhost ? '#0284c7' : '#92400e';
    c.lineWidth = 0.8;
    c.strokeRect(-2, -6, 2.8, 12);
    c.fillStyle = '#78350f';
    c.fillRect(-7, -1.3, 5, 2.6);
    c.beginPath();
    c.arc(-8, 0, 2, 0, Math.PI * 2);
    c.fillStyle = isBlueGhost ? '#bae6fd' : '#f59e0b';
    c.fill();
    c.restore();

    // 8. Шлем
    const helmGrad = c.createRadialGradient(-3, -2, 2, 0, 0, 12);
    if (isBlueGhost) {
        helmGrad.addColorStop(0, '#f0f9ff');
        helmGrad.addColorStop(0.35, '#7dd3fc');
        helmGrad.addColorStop(0.85, '#0284c7');
        helmGrad.addColorStop(1, '#0c4a6e');
    } else if (isGold) {
        helmGrad.addColorStop(0, '#fefce8');
        helmGrad.addColorStop(0.35, '#fde047');
        helmGrad.addColorStop(0.85, '#d97706');
        helmGrad.addColorStop(1, '#78350f');
    } else {
        helmGrad.addColorStop(0, '#f8fafc');
        helmGrad.addColorStop(0.35, '#94a3b8');
        helmGrad.addColorStop(0.85, '#475569');
        helmGrad.addColorStop(1, '#1e293b');
    }
    c.beginPath();
    c.arc(0, 0, 11.5, 0, Math.PI * 2);
    c.fillStyle = helmGrad;
    c.fill();
    c.strokeStyle = isBlueGhost ? '#38bdf8' : (isGold ? '#78350f' : '#0f172a');
    c.lineWidth = 1.8;
    c.stroke();

    // Забрало
    c.beginPath();
    c.moveTo(3, -9.5);
    c.lineTo(13, 0);
    c.lineTo(3, 9.5);
    c.closePath();
    const visorGrad = c.createLinearGradient(3, -9.5, 13, 0);
    visorGrad.addColorStop(0, isBlueGhost ? '#bae6fd' : (isGold ? '#fef08a' : '#cbd5e1'));
    visorGrad.addColorStop(1, isBlueGhost ? '#0284c7' : (isGold ? '#b45309' : '#334155'));
    c.fillStyle = visorGrad;
    c.fill();
    c.strokeStyle = isBlueGhost ? '#7dd3fc' : (isGold ? '#78350f' : '#0f172a');
    c.lineWidth = 1.4;
    c.stroke();

    c.strokeStyle = isBlueGhost ? '#0369a1' : '#0f172a';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(6, -4.5); c.lineTo(9.5, -2);
    c.moveTo(7, 0); c.lineTo(11, 0);
    c.moveTo(6, 4.5); c.lineTo(9.5, 2);
    c.stroke();

    // Крепление на макушке
    c.beginPath();
    c.arc(0, 0, 3.5, 0, Math.PI * 2);
    c.fillStyle = isBlueGhost ? '#7dd3fc' : (isGold ? '#fef08a' : '#fbbf24');
    c.fill();
    c.strokeStyle = isBlueGhost ? '#0284c7' : '#b45309';
    c.lineWidth = 1;
    c.stroke();

    // 10. Перо (султан)
    const featherSway = Math.sin(bounce * 1.5) * 2.5;
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-9, -10 + featherSway, -20, -7 + featherSway, -24, featherSway);
    c.bezierCurveTo(-20, 7 + featherSway, -9, 10 + featherSway, 0, 0);
    c.fillStyle = isBlueGhost ? '#0284c7' : (isGold ? '#1e40af' : '#991b1b');
    c.fill();

    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-7, -7 + featherSway, -17, -4 + featherSway, -21, featherSway);
    c.bezierCurveTo(-17, 4 + featherSway, -7, 7 + featherSway, 0, 0);
    c.fillStyle = isBlueGhost ? '#38bdf8' : (isGold ? '#3b82f6' : '#ef4444');
    c.fill();

    c.strokeStyle = isBlueGhost ? '#bae6fd' : (isGold ? '#93c5fd' : '#fca5a5');
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-10, -3 + featherSway, -18, featherSway);
    c.moveTo(0, 0);
    c.quadraticCurveTo(-9, 3 + featherSway, -16, 2 + featherSway);
    c.stroke();
    c.restore();

    drawHeroShield(c, bounce, timeNow, hasShield, isGold);
    c.restore();
}

function drawPlayer(px, py, bounce) {
    const b = Math.abs(Math.sin(bounce)) * 3.5;
    const isGhost = playerInvisible;
    drawHeroSprite(ctx, getActiveSkin(), px, py, bounce, player.angle, performance.now(), {
        inGame: true,
        hasShield: shieldActive,
        isInvisible: isGhost,
        isGrace: !isGhost && shieldGrace > 0
    });

    // Таймер невидимости над героем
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

    const freezeRemaining = guard.frozenUntil - mechanicTime;
    const frozen = freezeRemaining > 0;
    if (frozen) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(gpx, gpy, 23, 19, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.fill();
        ctx.restore();
    }

    // --- 1. Луч фонаря (строго вперед на viewDist клеток) ---
    ctx.save();
    ctx.translate(gpx, gpy);
    ctx.rotate(guard.angle);

    const coneLength = (guard.viewDist || 3.0) * CELL_SIZE;
    const halfAngle = (guard.viewAngle || 0.44) / 2;

    const coneGrad = ctx.createRadialGradient(10, -10, 5, 0, 0, coneLength);
    const beamAlpha = frozen ? 0.39 : guard.alertFlash > 0 ? 0.7 : 0.22;
    const beamColor = frozen ? '135, 216, 255' : guard.alertFlash > 0 ? '255, 40, 40' : '255, 70, 70';
    coneGrad.addColorStop(0, `rgba(${beamColor}, ${beamAlpha})`);
    coneGrad.addColorStop(0.8, `rgba(${beamColor}, ${beamAlpha * 0.4})`);
    coneGrad.addColorStop(1, `rgba(${beamColor}, 0)`);
    ctx.fillStyle = coneGrad;

    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.arc(0, 0, coneLength, -halfAngle, halfAngle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(${beamColor}, ${beamAlpha * 0.5})`;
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

    if (frozen) {
        const remainingFraction = Math.min(1, freezeRemaining / SKIN_ABILITIES.mage.duration);
        const startAngle = -Math.PI / 2;

        ctx.save();
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(gpx, gpy, 23, 19, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(5, 22, 38, 0.85)';
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(gpx, gpy, 23, 19, 0, startAngle, startAngle + Math.PI * 2 * remainingFraction);
        ctx.strokeStyle = '#a5e9ff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
    }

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
        const pulse = 0.42 + Math.sin(timeNow * 3) * 0.10;
        ctx.strokeStyle = `rgba(125, 211, 252, ${pulse})`;
        ctx.fillStyle = `rgba(125, 211, 252, ${pulse * 0.16})`;
        ctx.shadowColor = '#7dd3fc';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.rotate(timeNow * 1.2);
        ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
        ctx.setLineDash([5, 11]);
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

// Индикатор щита теперь вынесен в интерактивную кнопку #shieldHudBtn
function drawShieldHud() {
    updateShieldHudButton();
    updateSkinAbilityButton();
}

function render() {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2 - camera.x, H / 2 - camera.y);

    const timeNow = performance.now() * 0.001;
    const levelData = window.LEVELS[currentLevelIndex];
    const curMap = levelData.map;

    const viewLeft = camera.x - W / 2;
    const viewTop = camera.y - H / 2;
    const firstCol = Math.max(0, Math.floor(viewLeft / CELL_SIZE));
    const firstRow = Math.max(0, Math.floor(viewTop / CELL_SIZE));
    const lastCol = Math.min(curMap[0].length, Math.ceil((viewLeft + W) / CELL_SIZE));
    const lastRow = Math.min(curMap.length, Math.ceil((viewTop + H) / CELL_SIZE));

    // 1. Пол
    for (let y = firstRow; y < lastRow; y++) {
        for (let x = firstCol; x < lastCol; x++) {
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

    // 4. Стены и свет факелов поверх кладки.
    for (let y = firstRow; y < lastRow; y++) {
        for (let x = firstCol; x < lastCol; x++) {
            if (curMap[y][x] === 1) drawWall(x, y, curMap);
        }
    }
    for (const { x, y } of levelData.torches || []) {
        const dx = Math.abs((x + 0.5) * CELL_SIZE - camera.x);
        const dy = Math.abs((y + 0.5) * CELL_SIZE - camera.y);
        if (curMap[y]?.[x] === 1 && dx < W / 2 + 110 && dy < H / 2 + 110) drawTorch(x, y, timeNow);
    }

    // 5. Охранники и статуи-дозорные (конусы + тела)
    for (const statue of currentStatues) {
        drawStatue(statue, timeNow);
    }
    for (const guard of guards) {
        drawGuard(guard, timeNow);
    }

    // 6. Игрок
    drawShieldAura(player.x * CELL_SIZE, player.y * CELL_SIZE, timeNow);
    drawPlayer(player.x * CELL_SIZE, player.y * CELL_SIZE, player.bounce);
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
// СТАРТ ИГРЫ
// =======================================================
const progressDialog = document.getElementById('progress-loading');
const progressMessage = document.getElementById('progress-loading-message');
const progressActions = document.getElementById('progress-loading-actions');

function startGame(progress) {
    levelsResetAt = progress.levelsResetAt || 0;
    unlockedLevel = Math.min(progress.unlockedLevel, window.LEVELS.length - 1);
    cleanLevelsSet.clear();
    progress.cleanLevels.forEach(level => cleanLevelsSet.add(level));
    claimedGemLevelsSet.clear();
    progress.claimedGemLevels.forEach(level => claimedGemLevelsSet.add(level));
    ownedSkinsSet.clear();
    progress.ownedSkins.forEach(hero => ownedSkinsSet.add(hero));
    selectedSkin = progress.selectedSkin;
    const savedTrial = SKIN_TRIALS[progress.skinTrialLevel];
    skinTrialLevel = savedTrial && !ownedSkinsSet.has(savedTrial.skinId) ? progress.skinTrialLevel : null;
    gemsBalance = progress.gemsBalance;
    shieldCount = progress.shieldCount;

    gameStarted = true;
    resizeCanvas();
    setupLevel(unlockedLevel);
    updateShopDot();
    updateShieldHudButton();
    render();
    progressDialog.close();
    lastFrameTime = performance.now();
    requestAnimationFrame(gameLoop);
    window.YandexManager?.notifyGameReady();
}

async function loadGame() {
    const manager = window.YandexManager;
    progressMessage.textContent = 'Загружаем сохранение…';
    progressActions.hidden = true;
    let progress;
    try {
        await manager?.init();
        progress = manager ? await manager.loadProgress() : initialProgress;
    } catch (error) {
        console.warn('Не удалось загрузить сохранение:', error);
        progressMessage.textContent = 'Облачное сохранение недоступно';
        progressActions.hidden = false;
        manager?.notifyGameReady();
        return;
    }
    startGame(progress);
}

progressDialog.addEventListener('cancel', event => event.preventDefault());
document.getElementById('progress-retry').onclick = loadGame;
document.getElementById('progress-local').onclick = () => {
    const manager = window.YandexManager;
    manager.localOnly = true;
    startGame(manager.getLocalProgress());
};
progressDialog.showModal();
loadGame();
