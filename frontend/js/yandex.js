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
    cloudProgressQueue: Promise.resolve(),
    cloudSynced: false,
    localOnly: false,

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
            updatedAt: 0,
            levelsResetAt: 0,
            cleanLevels: [],
            gemsBalance: 0,
            claimedGemLevels: [],
            claimedGemLevelsResetAt: 0,
            ownedSkins: ['knight'],
            selectedSkin: 'knight',
            skinTrialLevel: null,
            shieldCount: 0
        };
    },

    _normalizeProgress(data) {
        const d = data && typeof data === 'object' ? data : {};
        const levelsResetAt = Number.isSafeInteger(d.levelsResetAt) && d.levelsResetAt > 0 ? d.levelsResetAt : 0;
        // Старые сохранения после сброса могли содержать награды из предыдущего прохождения.
        const claimedGemLevels = (d.claimedGemLevelsResetAt ?? 0) === levelsResetAt && Array.isArray(d.claimedGemLevels)
            ? Array.from(new Set(d.claimedGemLevels.filter(n => typeof n === 'number'))).sort((a, b) => a - b)
            : [];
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
            levelsResetAt,
            updatedAt: Number.isSafeInteger(d.updatedAt) && d.updatedAt > 0 ? d.updatedAt : 0,
            cleanLevels: Array.isArray(d.cleanLevels) ? Array.from(new Set(d.cleanLevels.filter(n => typeof n === 'number'))).sort((a, b) => a - b) : [],
            gemsBalance: (typeof d.gemsBalance === 'number' && d.gemsBalance >= 0) ? Math.floor(d.gemsBalance) : 0,
            claimedGemLevels,
            claimedGemLevelsResetAt: levelsResetAt,
            ownedSkins: uniqueOwned,
            selectedSkin: selected,
            skinTrialLevel: Number.isSafeInteger(d.skinTrialLevel) && d.skinTrialLevel >= 0 && !claimedGemLevels.includes(d.skinTrialLevel) ? d.skinTrialLevel : null,
            shieldCount: (typeof d.shieldCount === 'number' && d.shieldCount >= 0) ? Math.min(9, Math.floor(d.shieldCount)) : 0
        };
    },

    get progressStorageKey() {
        return this.localOnly ? this.STORAGE_KEY + '_offline' : this.STORAGE_KEY;
    },

    getLocalProgress() {
        try {
            const raw = localStorage.getItem(this.progressStorageKey)
                ?? (this.localOnly ? localStorage.getItem(this.STORAGE_KEY) : null);
            if (!raw) return this._defaultProgress();
            return this._normalizeProgress(JSON.parse(raw));
        } catch (e) {
            return this._defaultProgress();
        }
    },

    getLocalUnlockedLevel() {
        return this.getLocalProgress().unlockedLevel;
    },

    saveProgress(unlockedLevel, cleanLevels = null, extra = null, resetLevels = false) {
        const currentLocal = this.getLocalProgress();
        const levelsResetAt = resetLevels
            ? Math.max(Date.now(), currentLocal.levelsResetAt + 1)
            : currentLocal.levelsResetAt;

        const ext = extra && typeof extra === 'object' ? extra : {};
        const claimedGemLevels = resetLevels ? [] : [
            ...currentLocal.claimedGemLevels,
            ...(Array.isArray(ext.claimedGemLevels) ? ext.claimedGemLevels : [])
        ];
        const mergedSkins = Array.from(new Set([
            'knight',
            ...currentLocal.ownedSkins,
            ...(Array.isArray(ext.ownedSkins) ? ext.ownedSkins : [])
        ]));

        const payload = this._normalizeProgress({
            updatedAt: Math.max(Date.now(), currentLocal.updatedAt + 1),
            unlockedLevel: resetLevels ? 0 : Math.max(currentLocal.unlockedLevel, unlockedLevel),
            cleanLevels: resetLevels ? [] : [...currentLocal.cleanLevels, ...(Array.isArray(cleanLevels) ? cleanLevels : [])],
            levelsResetAt,
            gemsBalance: typeof ext.gemsBalance === 'number' ? ext.gemsBalance : currentLocal.gemsBalance,
            claimedGemLevels,
            claimedGemLevelsResetAt: levelsResetAt,
            ownedSkins: mergedSkins,
            skinTrialLevel: resetLevels ? null : (Object.hasOwn(ext, 'skinTrialLevel') ? ext.skinTrialLevel : currentLocal.skinTrialLevel),
            selectedSkin: typeof ext.selectedSkin === 'string' ? ext.selectedSkin : currentLocal.selectedSkin,
            shieldCount: typeof ext.shieldCount === 'number' ? ext.shieldCount : currentLocal.shieldCount
        });

        try {
            localStorage.setItem(this.progressStorageKey, JSON.stringify(payload));
        } catch (e) {
            console.warn('Не удалось сохранить прогресс в localStorage:', e);
        }

        if (this.cloudSynced && !this.localOnly) this._saveCloudProgress(payload);
        return payload;
    },

    resetProgress(economy = null) {
        return this.saveProgress(0, [], economy, true);
    },

    _queueCloudProgress(task) {
        const sdk = this.ysdk;
        if (!sdk || typeof sdk.getPlayer !== 'function') return;
        this.cloudProgressQueue = this.cloudProgressQueue
            .then(() => sdk.getPlayer({ scopes: false }))
            .then(player => player && task(player))
            .catch(() => {});
    },

    _saveCloudProgress(progress) {
        this._queueCloudProgress(player => player.setData(progress));
    },

    async _withStartupTimeout(promise) {
        let timeout;
        try {
            return await Promise.race([
                promise,
                new Promise((_, reject) => {
                    timeout = setTimeout(() => reject(new Error('Progress startup timeout')), 8000);
                })
            ]);
        } finally {
            clearTimeout(timeout);
        }
    },

    async loadProgress() {
        if (!this.ysdk || this.localOnly) return this.getLocalProgress();

        const remote = await this._withStartupTimeout((async () => {
            const player = await this.ysdk.getPlayer({ scopes: false });
            return player.getData(Object.keys(this._defaultProgress()));
        })());
        const local = this.getLocalProgress();
        const cloud = this._normalizeProgress(remote);
        const hasCloudSave = remote && Object.keys(this._defaultProgress()).some(key => Object.hasOwn(remote, key));
        const economy = hasCloudSave && cloud.updatedAt >= local.updatedAt ? cloud : local;
        const levelsResetAt = Math.max(local.levelsResetAt, cloud.levelsResetAt);
        const localLevels = local.levelsResetAt === levelsResetAt ? local : this._defaultProgress();
        const cloudLevels = cloud.levelsResetAt === levelsResetAt ? cloud : this._defaultProgress();

        const merged = this._normalizeProgress({
            ...economy,
            updatedAt: economy.updatedAt || Date.now(),
            unlockedLevel: Math.max(localLevels.unlockedLevel, cloudLevels.unlockedLevel),
            cleanLevels: [...localLevels.cleanLevels, ...cloudLevels.cleanLevels],
            levelsResetAt,
            claimedGemLevels: economy.levelsResetAt === levelsResetAt ? economy.claimedGemLevels : [],
            claimedGemLevelsResetAt: levelsResetAt,
            skinTrialLevel: economy.levelsResetAt === levelsResetAt ? economy.skinTrialLevel : null
        });

        try {
            localStorage.setItem(this.progressStorageKey, JSON.stringify(merged));
        } catch (e) {}
        this.cloudSynced = true;
        if (!hasCloudSave || JSON.stringify(merged) !== JSON.stringify(cloud)) this._saveCloudProgress(merged);
        return merged;
    },

    async init() {
        if (this.isInitialized || typeof YaGames === 'undefined') return;
        this.ysdk = await this._withStartupTimeout(YaGames.init());
        window.ysdk = this.ysdk;
        this.isInitialized = true;
        this._trySendLoadingReady();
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
    // Награда выдаётся только по событию onRewarded от SDK.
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
                            if (closed) return;
                            this.gameplayStop();
                            if (window.sounds) window.sounds.setAdMuted(true);
                            if (callbacks.onOpen) callbacks.onOpen();
                        },
                        onRewarded: () => {
                            if (closed || rewarded) return;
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
        } else {
            console.log('ℹ️ Rewarded-реклама недоступна, награда не выдаётся.');
            if (callbacks.onError) callbacks.onError('SDK_UNAVAILABLE');
            finishOnce(false);
        }
    }
};

// Экспортируем в глобальный объект
window.YandexManager = YandexManager;