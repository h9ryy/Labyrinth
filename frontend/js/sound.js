// Web Audio API звуковой движок без внешних аудио-файлов
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.focusMuted = false;
        this.adMuted = false;
    }

    _syncContextState() {
        if (!this.ctx) return;
        if ((!this.enabled || this.focusMuted || this.adMuted) && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
        } else if (this.enabled && !this.focusMuted && !this.adMuted && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    setFocusMuted(muted) {
        this.focusMuted = Boolean(muted);
        this._syncContextState();
    }

    setAdMuted(muted) {
        this.adMuted = Boolean(muted);
        this._syncContextState();
    }

    isActive() {
        return this.enabled && !this.focusMuted && !this.adMuted;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        this._syncContextState();
        return this.enabled;
    }

    // Звон кристалла (хрустальный мажорный звон)
    playGemSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const freqs = [587.33, 880, 1174.66]; // D5, A5, D6
        freqs.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.05);

            gain.gain.setValueAtTime(0.18, now + idx * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.35);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + idx * 0.05);
            osc.stop(now + idx * 0.05 + 0.35);
        });
    }

    // Открытие портала: тёплый аккорд ре минор с хрустальным верхом.
    playPortalOpenSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        // Нижние ноты поднимаются из звона последнего кристалла.
        const notes = [
            { frequency: 293.66, type: 'triangle', delay: 0.06, attack: 0.14, duration: 1.15, volume: 0.105 }, // D4
            { frequency: 440.00, type: 'sine', delay: 0.17, attack: 0.10, duration: 0.95, volume: 0.090 },     // A4
            { frequency: 698.46, type: 'sine', delay: 0.30, attack: 0.045, duration: 0.78, volume: 0.075 },   // F5
            { frequency: 1174.66, type: 'sine', delay: 0.43, attack: 0.035, duration: 0.72, volume: 0.050 }   // D6
        ];

        for (const { frequency, type, delay, attack, duration, volume } of notes) {
            const start = now + delay;
            const end = start + duration;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(frequency, start);
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(volume, start + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, end - 0.02);
            gain.gain.linearRampToValueAtTime(0, end);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(end);
        }
    }

    // Звук тревоги (поимка охранником)
    playAlertSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.3);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.35);
    }

    // Звук невидимости (мистическое рассеивание)
    playInvisSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const notes = [659.25, 783.99, 1046.5]; // E5, G5, C6
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);

            gain.gain.setValueAtTime(0.15, now + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.4);
        });
    }

    // Звук победы
    playVictorySound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const notes = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.12);

            gain.gain.setValueAtTime(0.2, now + idx * 0.12);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + idx * 0.12);
            osc.stop(now + idx * 0.12 + 0.45);
        });
    }

    // Звон ключа и открытия решётки
    playKeySound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const freqs = [523.25, 659.25, 1046.5]; // C5, E5, C6
        freqs.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);

            gain.gain.setValueAtTime(0.18, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.3);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.3);
        });
    }

    // Шажок
    playStepSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.08);
    }

    // Телепортация через руну
    playTeleportSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.16);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);

        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.3);
    }

    // Нажатие рунной плиты
    playPlateSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        [440, 660].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.05);
            gain.gain.setValueAtTime(0.12, now + idx * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.18);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.05);
            osc.stop(now + idx * 0.05 + 0.2);
        });
    }

    // Подбор Сферы Тени (восходящее мистическое «вуум»)
    playOrbSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.35);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
    }

    // Поломка щита (короткий звон со спадом)
    playShieldBreakSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        [880, 660, 440].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);
            gain.gain.setValueAtTime(0.09, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.24);
        });
    }

    // Покупка в магазине / выбор скина
    playBuySound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        [587.33, 880, 1174.66].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.055);
            gain.gain.setValueAtTime(0.14, now + idx * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.055);
            osc.stop(now + idx * 0.055 + 0.26);
        });
    }

    // Активация щита
    playShieldActivateSound() {
        if (!this.isActive()) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        [392, 523.25, 783.99].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.045);
            gain.gain.setValueAtTime(0.14, now + idx * 0.045);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.3);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.045);
            osc.stop(now + idx * 0.045 + 0.32);
        });
    }
}

window.sounds = new SoundEngine();