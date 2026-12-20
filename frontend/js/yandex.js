// =======================================================
// YANDEX GAMES SDK И МОДУЛЬ РЕКЛАМЫ (YANDEX.JS)
// Специализированный модуль интеграции с платформой Яндекс Игры
// =======================================================

const YandexManager = {
    ysdk: null,
    isInitialized: false,
    isGameReady: false,
    loadingReadySent: false,
    isAdOpen: false,
    isGameplayActive: false,
    STORAGE_KEY: 'dungeons_gems_progress_v1',

    isDevLocalMode() {
        if (typeof window === 'undefined' || !window.location) return false;
        const host = window.location.hostname;
        const isLocalOrigin = window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1';
        return isLocalOrigin && !this.ysdk;
    },

    gameplayStart() {
        if (this.isGameplayActive) return;
        this.isGameplayActive = true;
        try {
            if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
                this.ysdk.features.GameplayAPI.start();
            }
        } catch (e) {}
    },

    gameplayStop() {
        if (!this.isGameplayActive) return;
        this.isGameplayActive = false;
        try {
            if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
                this.ysdk.features.GameplayAPI.stop();
            }
        } catch (e) {}
    },

    _defaultProgress() {
        return {
            unlockedLevel: 0,
            cleanLevels: [],
            gemsBalance: 0,
            claimedGemLevels: [],
            ownedSkins: ['knight'],
            selectedSkin: 'knight',
            shieldCount: 0
        };
    },

    _normalizeProgress(data) {
        const d = data && typeof data === 'object' ? data : {};
        const owned = Array.isArray(d.ownedSkins)
            ? d.ownedSkins.filter(s => typeof s === 'string' && s.length > 0)
            : [];
        if (!owned.includes('knight')) owned.unshift('knight');
        const uniqueOwned = Array.from(new Set(owned));
        const selected = (typeof d.selectedSkin === 'string' && uniqueOwned.includes(d.selectedSkin))
            ? d.selectedSkin
            : 'knight';
        return {
            unlockedLevel: (typeof d.unlockedLevel === 'number' && d.unlockedLevel >= 0) ? d.unlockedLevel : 0,
            cleanLevels: Array.isArray(d.cleanLevels) ? Array.from(new Set(d.cleanLevels.filter(n => typeof n === 'number'))).sort((a, b) => a - b) : [],
            gemsBalance: (typeof d.gemsBalance === 'number' && d.gemsBalance >= 0) ? Math.floor(d.gemsBalance) : 0,
            claimedGemLevels: Array.isArray(d.claimedGemLevels) ? Array.from(new Set(d.claimedGemLevels.filter(n => typeof n === 'number'))).sort((a, b) => a - b) : [],
            ownedSkins: uniqueOwned,
            selectedSkin: selected,
            shieldCount: (typeof d.shieldCount === 'number' && d.shieldCount >= 0) ? Math.min(9, Math.floor(d.shieldCount)) : 0
        };
    },

    getLocalProgress() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return this._defaultProgress();
            return this._normalizeProgress(JSON.parse(raw));
        } catch (e) {
            return this._defaultProgress();
        }
    },

    getLocalUnlockedLevel() {
        return this.getLocalProgress().unlockedLevel;
    },

    saveProgress(unlockedLevel, cleanLevels = null, extra = null) {
        const currentLocal = this.getLocalProgress();
        const bestUnlocked = Math.max(currentLocal.unlockedLevel, unlockedLevel);
        const mergedClean = Array.from(new Set([
            ...currentLocal.cleanLevels,
            ...(Array.isArray(cleanLevels) ? cleanLevels : [])
        ])).sort((a, b) => a - b);

        const ext = extra && typeof extra === 'object' ? extra : {};
        const mergedClaimed = Array.from(new Set([
            ...currentLocal.claimedGemLevels,
            ...(Array.isArray(ext.claimedGemLevels) ? ext.claimedGemLevels : [])
        ])).sort((a, b) => a - b);
        const mergedSkins = Array.from(new Set([
            'knight',
            ...currentLocal.ownedSkins,
            ...(Array.isArray(ext.ownedSkins) ? ext.ownedSkins : [])
        ]));

        const payload = this._normalizeProgress({
            unlockedLevel: bestUnlocked,
            cleanLevels: mergedClean,
            gemsBalance: typeof ext.gemsBalance === 'number' ? ext.gemsBalance : currentLocal.gemsBalance,
            claimedGemLevels: mergedClaimed,
            ownedSkins: mergedSkins,
            selectedSkin: typeof ext.selectedSkin === 'string' ? ext.selectedSkin : currentLocal.selectedSkin,
            shieldCount: typeof ext.shieldCount === 'number' ? ext.shieldCount : currentLocal.shieldCount
        });

        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
        } catch (e) {
            console.warn('Не удалось сохранить прогресс в localStorage:', e);
        }

        if (this.ysdk && typeof this.ysdk.getPlayer === 'function') {
            try {
                this.ysdk.getPlayer({ scopes: false }).then(player => {
                    if (player && typeof player.setData === 'function') {
                        player.setData(payload).catch(() => {});
                    }
                }).catch(() => {});
            } catch (e) {}
        }
        return payload;
    },

    resetProgress() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
        } catch (e) {}

        if (this.ysdk && typeof this.ysdk.getPlayer === 'function') {
            try {
                const empty = this._defaultProgress();
                this.ysdk.getPlayer({ scopes: false }).then(player => {
                    if (player && typeof player.setData === 'function') {
                        player.setData(empty).catch(() => {});
                    }
                }).catch(() => {});
            } catch (e) {}
        }
    },

    loadProgress(callback) {
        const localData = this.getLocalProgress();
        if (callback) callback(localData);

        if (this.ysdk && typeof this.ysdk.getPlayer === 'function') {
            try {
                this.ysdk.getPlayer({ scopes: false }).then(player => {
                    if (player && typeof player.getData === 'function') {
                        player.getData(['unlockedLevel', 'cleanLevels', 'gemsBalance', 'claimedGemLevels', 'ownedSkins', 'selectedSkin', 'shieldCount']).then(data => {
                            const cloud = this._normalizeProgress(data);
                            const bestUnlocked = Math.max(localData.unlockedLevel, cloud.unlockedLevel);
                            const mergedClean = Array.from(new Set([...localData.cleanLevels, ...cloud.cleanLevels])).sort((a, b) => a - b);
                            const mergedClaimed = Array.from(new Set([...localData.claimedGemLevels, ...cloud.claimedGemLevels])).sort((a, b) => a - b);
                            const mergedSkins = Array.from(new Set(['knight', ...localData.ownedSkins, ...cloud.ownedSkins]));
                            const bestGems = Math.max(localData.gemsBalance, cloud.gemsBalance);
                            const bestShield = Math.max(localData.shieldCount, cloud.shieldCount);
                            const selected = mergedSkins.includes(localData.selectedSkin)
                                ? localData.selectedSkin
                                : (mergedSkins.includes(cloud.selectedSkin) ? cloud.selectedSkin : 'knight');

                            const changed =
                                bestUnlocked > localData.unlockedLevel ||
                                mergedClean.length > localData.cleanLevels.length ||
                                mergedClaimed.length > localData.claimedGemLevels.length ||
                                mergedSkins.length > localData.ownedSkins.length ||
                                bestGems > localData.gemsBalance ||
                                bestShield > localData.shieldCount;

                            if (changed) {
                                const merged = this._normalizeProgress({
                                    unlockedLevel: bestUnlocked,
                                    cleanLevels: mergedClean,
                                    gemsBalance: bestGems,
                                    claimedGemLevels: mergedClaimed,
                                    ownedSkins: mergedSkins,
                                    selectedSkin: selected,
                                    shieldCount: bestShield
                                });
                                try {
                                    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(merged));
                                } catch (e) {}
                                if (callback) callback(merged);
                            }
                        }).catch(() => {});
                    }
                }).catch(() => {});
            } catch (e) {}
        }
    },

    // 1. Инициализация SDK (без преждевременного LoadingAPI.ready())
    init(onReadyCallback) {
        if (typeof YaGames !== 'undefined') {
            YaGames.init().then(_ysdk => {
                this.ysdk = _ysdk;
                this.isInitialized = true;
                window.ysdk = _ysdk;

                console.log('✅ Yandex Games SDK успешно инициализирован');
                this._trySendLoadingReady();
                if (this.isGameplayActive && !this.isAdOpen) {
                    try {
                        if (this.ysdk.features && this.ysdk.features.GameplayAPI) {
                            this.ysdk.features.GameplayAPI.start();
                        }
                    } catch (e) {}
                }
                if (onReadyCallback) onReadyCallback(this.ysdk);
            }).catch(err => {
                console.warn('⚠️ Ошибка инициализации Yandex SDK:', err);
                if (onReadyCallback) onReadyCallback(null);
            });
        } else {
            console.log('ℹ️ Локальный запуск без YaGames SDK');
            if (onReadyCallback) onReadyCallback(null);
        }
    },

    // Вызывается из game.js, когда уровень, канвас и первый кадр полностью готовы
    notifyGameReady() {
        this.isGameReady = true;
        this._trySendLoadingReady();
    },

    _trySendLoadingReady() {
        if (!this.isInitialized || !this.isGameReady || this.loadingReadySent) return;
        this.loadingReadySent = true;
        try {
            if (this.ysdk && this.ysdk.features && this.ysdk.features.LoadingAPI) {
                this.ysdk.features.LoadingAPI.ready();
            } else if (this.ysdk && this.ysdk.features && this.ysdk.features.loading_api) {
                this.ysdk.features.loading_api.ready();
            }
        } catch (e) {
            console.warn('⚠️ Ошибка вызова LoadingAPI.ready():', e);
        }
    },

    // 2. Межстраничная полноэкранная реклама (Fullscreen Adv)
    // Показывается строго между уровнями. Защищена от параллельных и повторных вызовов.
    showFullscreen(callbacks = {}) {
        if (this.isAdOpen) return;

        let executed = false;
        const runOnce = (wasShown) => {
            if (executed) return;
            executed = true;
            this.isAdOpen = false;
            if (window.sounds) window.sounds.setAdMuted(false);
            if (callbacks.onClose) callbacks.onClose(wasShown);
        };

        if (this.ysdk && this.ysdk.adv) {
            this.isAdOpen = true;
            try {
                this.ysdk.adv.showFullscreenAdv({
                    callbacks: {
                        onOpen: () => {
                            this.gameplayStop();
                            if (window.sounds) window.sounds.setAdMuted(true);
                            if (callbacks.onOpen) callbacks.onOpen();
                        },
                        onClose: (wasShown) => {
                            runOnce(wasShown);
                        },
                        onError: (error) => {
                            console.warn('Ошибка при показе fullscreen рекламы:', error);
                            if (callbacks.onError) callbacks.onError(error);
                            runOnce(false);
                        }
                    }
                });
            } catch (e) {
                console.warn('Исключение при вызове showFullscreenAdv:', e);
                if (callbacks.onError) callbacks.onError(e);
                runOnce(false);
            }
        } else {
            if (callbacks.onError) callbacks.onError('SDK_UNAVAILABLE');
            runOnce(false);
        }
    },

    // 3. Видеореклама с вознаграждением (Rewarded Video)
    // Награда выдаётся строго внутри onRewarded. В локальном режиме без SDK награда НЕ выдаётся.
    showRewarded(callbacks = {}) {
        if (this.isAdOpen) return;

        let rewarded = false;
        let closed = false;
        const finishOnce = (wasShown) => {
            if (closed) return;
            closed = true;
            this.isAdOpen = false;
            if (window.sounds) window.sounds.setAdMuted(false);
            if (callbacks.onClose) callbacks.onClose(wasShown, rewarded);
        };

        if (this.ysdk && this.ysdk.adv) {
            this.isAdOpen = true;
            try {
                this.ysdk.adv.showRewardedVideo({
                    callbacks: {
                        onOpen: () => {
                            this.gameplayStop();
                            if (window.sounds) window.sounds.setAdMuted(true);
                            if (callbacks.onOpen) callbacks.onOpen();
                        },
                        onRewarded: () => {
                            rewarded = true;
                            if (callbacks.onRewarded) callbacks.onRewarded();
                        },
                        onClose: (wasShown) => {
                            finishOnce(wasShown);
                        },
                        onError: (error) => {
                            console.warn('Ошибка при показе rewarded рекламы:', error);
                            if (callbacks.onError) callbacks.onError(error);
                            finishOnce(false);
                        }
                    }
                });
            } catch (e) {
                console.warn('Исключение при вызове showRewardedVideo:', e);
                if (callbacks.onError) callbacks.onError(e);
                finishOnce(false);
            }
        } else if (this.isDevLocalMode()) {
            console.log('🧪 [DEV] Локальный тест: rewarded-награда выдана без рекламы');
            rewarded = true;
            if (callbacks.onRewarded) callbacks.onRewarded();
            finishOnce(true);
        } else {
            console.log('ℹ️ Rewarded-реклама недоступна, награда не выдаётся.');
            if (callbacks.onError) callbacks.onError('SDK_UNAVAILABLE');
            finishOnce(false);
        }
    }
};

// Экспортируем в глобальный объект
window.YandexManager = YandexManager;
