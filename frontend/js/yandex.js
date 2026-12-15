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

    getLocalProgress() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return { unlockedLevel: 0, cleanLevels: [] };
            const parsed = JSON.parse(raw);
            return {
                unlockedLevel: typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 0 ? parsed.unlockedLevel : 0,
                cleanLevels: Array.isArray(parsed.cleanLevels) ? parsed.cleanLevels.filter(n => typeof n === 'number') : []
            };
        } catch (e) {
            return { unlockedLevel: 0, cleanLevels: [] };
        }
    },

    getLocalUnlockedLevel() {
        return this.getLocalProgress().unlockedLevel;
    },

    saveProgress(unlockedLevel, cleanLevels = null) {
        const currentLocal = this.getLocalProgress();
        const bestUnlocked = Math.max(currentLocal.unlockedLevel, unlockedLevel);
        const mergedClean = Array.from(new Set([
            ...currentLocal.cleanLevels,
            ...(Array.isArray(cleanLevels) ? cleanLevels : [])
        ])).sort((a, b) => a - b);

        const payload = { unlockedLevel: bestUnlocked, cleanLevels: mergedClean };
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
    },

    resetProgress() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
        } catch (e) {}

        if (this.ysdk && typeof this.ysdk.getPlayer === 'function') {
            try {
                this.ysdk.getPlayer({ scopes: false }).then(player => {
                    if (player && typeof player.setData === 'function') {
                        player.setData({ unlockedLevel: 0, cleanLevels: [] }).catch(() => {});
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
                        player.getData(['unlockedLevel', 'cleanLevels']).then(data => {
                            const cloudUnlocked = (data && typeof data.unlockedLevel === 'number') ? data.unlockedLevel : 0;
                            const cloudClean = (data && Array.isArray(data.cleanLevels)) ? data.cleanLevels : [];
                            const bestUnlocked = Math.max(localData.unlockedLevel, cloudUnlocked);
                            const mergedClean = Array.from(new Set([...localData.cleanLevels, ...cloudClean])).sort((a, b) => a - b);

                            if (bestUnlocked > localData.unlockedLevel || mergedClean.length > localData.cleanLevels.length) {
                                const merged = { unlockedLevel: bestUnlocked, cleanLevels: mergedClean };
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
