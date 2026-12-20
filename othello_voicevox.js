/* ==========================================================================
  【オセロプログラム VOICEVOX音声統括モジュール】
  ファイル名: othello_voicevox.js
  【厳選十傑話者 ＆ 先行合成パイプライン ＆ オセロ専門読み辞書 ＆ 安全フォールバック】
========================================================================== */

(function(global) {
    'use strict';

    // =========================================================
    // 1. 厳選十傑話者定義 ＆ オセロ専門発音辞書
    // =========================================================

    const VOICEVOX_CHARACTERS = [
        { id: 13, name: "青山龍星", role: "宮廷元老・大賢者", greeting: "我が深慮に応ぜよ。盤上の真理と急所を見極めるのじゃ！" },
        { id: 11, name: "玄野武宏", role: "王立近衛騎士団長", greeting: "騎士団の誇り高き一手、とくとご覧あれ！ 進軍せよ！" },
        { id: 29, name: "剣崎雌雄", role: "帝国首席数理参謀", greeting: "一手たりとも動揺するな。数理とパリティの理を解き明かそう。" },
        { id: 32, name: "白上虎太郎", role: "気鋭の若き公爵", greeting: "公爵家の名にかけて、必ずや最善の一手を掴み取ってみせます！" },
        { id: 2,  name: "四国めたん", role: "首席宮廷令嬢", greeting: "背筋を伸ばしなさい。王朝の気品ある華麗な勝利を授けますわ。" },
        { id: 8,  name: "春日部つむぎ", role: "宮廷吟遊詩人", greeting: "はーい！ 宮廷オセロの奥義だよ。しっかり耳を澄ませてね！" },
        { id: 10, name: "雨晴はう", role: "聖堂の慈愛導師", greeting: "迷いし着手を優しく導き、勝利への祈りを捧げましょう。" },
        { id: 9,  name: "波音リツ", role: "近衛戦術監査官", greeting: "二手先を読めぬ者に、この布陣を破ることなど断じて許さぬ！" },
        { id: 14, name: "冥鳴ひまり", role: "夜会の小悪魔侯爵", greeting: "ふふっ、この甘美な罠に気づけるかしら？ じっくり懊悩なさい。" },
        { id: 3,  name: "ずんだもん", role: "宮廷の妖精眷属", greeting: "王宮の妖精ずんだもんが、オセロの勝ち方を教えるのだ！ まかせるのだ！" }
    ];

    const OTHELLO_DICTIONARY = [
        { p: /Xマス|Ｘマス/g, r: "えっくすます" },
        { p: /Cマス|Ｃマス/g, r: "しーます" },
        { p: /A1|Ａ１/g, r: "えーいち" },
        { p: /A8|Ａ８/g, r: "えーはち" },
        { p: /H1|Ｈ１/g, r: "えいちいち" },
        { p: /H8|Ｈ８/g, r: "えいちはち" },
        { p: /B2|Ｂ２/g, r: "びーに" },
        { p: /G2|Ｇ２/g, r: "じーに" },
        { p: /B7|Ｂ７/g, r: "びーなな" },
        { p: /G7|Ｇ７/g, r: "じーなな" },
        { p: /B1|Ｂ１/g, r: "びーいち" },
        { p: /G1|Ｇ１/g, r: "じーいち" },
        { p: /A2|Ａ２/g, r: "えーに" },
        { p: /A7|Ａ７/g, r: "えーなな" },
        { p: /B8|Ｂ８/g, r: "びーはち" },
        { p: /G8|Ｇ８/g, r: "じーはち" },
        { p: /H2|Ｈ２/g, r: "えいちに" },
        { p: /H7|Ｈ７/g, r: "えいちなな" },
        { p: /中割り/g, r: "なかわり" },
        { p: /角（かど）|四隅（角・隅）|四隅/g, r: "かど" },
        { p: /角/g, r: "かど" },
        { p: /手番/g, r: "てばん" },
        { p: /着手/g, r: "ちゃくしゅ" },
        { p: /確定石/g, r: "かくていいし" },
        { p: /開放度/g, r: "かいほうど" },
        { p: /パリティ/g, r: "ぱりてぃ" },
        { p: /最善手/g, r: "さいぜんて" },
        { p: /次善手/g, r: "じぜんて" },
        { p: /悪手/g, r: "あくしゅ" },
        { p: /好手/g, r: "こうしゅ" },
        { p: /偶数空き/g, r: "ぐうすうあき" },
        { p: /奇数空き/g, r: "きすうあき" },
        { p: /クサビ/g, r: "くさび" },
        { p: /ウイング/g, r: "ういんぐ" },
        { p: /山（やま）|山/g, r: "やま" },
        { p: /辺（へん）|辺/g, r: "へん" },
        { p: /盤面/g, r: "ばんめん" },
        { p: /序盤/g, r: "じょばん" },
        { p: /中盤/g, r: "ちゅうばん" },
        { p: /終盤/g, r: "しゅうばん" },
        { p: /先手/g, r: "せんて" },
        { p: /後手/g, r: "ごて" },
        { p: /一手/g, r: "ひとて" },
        { p: /次の一手/g, r: "つぎのひとて" },
        { p: /打てる場所/g, r: "うてるばしょ" },
        { p: /打てるマス/g, r: "うてるます" }
    ];

    // =========================================================
    // 2. 内部状態管理
    // =========================================================

    const STORAGE_KEY_SPEAKER = 'othello_voicevox_speaker_id';
    const STORAGE_KEY_CUSTOM_URL = 'othello_voicevox_custom_url';

    let isConnected = false;
    let voicevoxVersion = '';
    let selectedSpeakerId = 3; // デフォルト：ずんだもん

    let currentAudio = null;
    let isPipelineReading = false;
    let pipelineAbortController = null;

    const voiceParams = {
        speed: 1.05,
        pitch: 0.00,
        intonation: 1.10
    };

    function loadSavedSettings() {
        try {
            const savedSpk = localStorage.getItem(STORAGE_KEY_SPEAKER);
            if (savedSpk) {
                const idNum = parseInt(savedSpk, 10);
                if (VOICEVOX_CHARACTERS.some(c => c.id === idNum)) {
                    selectedSpeakerId = idNum;
                }
            }
        } catch (e) {}
    }
    loadSavedSettings();

    function saveSelectedSpeaker(id) {
        selectedSpeakerId = id;
        try {
            localStorage.setItem(STORAGE_KEY_SPEAKER, String(id));
        } catch (e) {}
    }

    // =========================================================
    // 3. 通信・接続解決（Tailscale HTTPS / LAN / Localhost）
    // =========================================================

    function detectDefaultBaseUrl() {
        try {
            const savedCustom = localStorage.getItem(STORAGE_KEY_CUSTOM_URL);
            if (savedCustom && savedCustom.trim()) {
                let u = savedCustom.trim();
                if (u.endsWith('/')) u = u.slice(0, -1);
                return u;
            }
            if (typeof window !== 'undefined' && window.location) {
                if (window.location.protocol === 'https:') {
                    return `${window.location.origin}/voicevox`;
                }
                const host = window.location.hostname;
                if (host !== 'localhost' && host !== '127.0.0.1' && host !== '') {
                    return `http://${host}:50021`;
                }
            }
        } catch (e) {}
        return 'http://127.0.0.1:50021';
    }

    let apiBaseUrl = detectDefaultBaseUrl();

    function getApiBaseUrl() {
        return apiBaseUrl;
    }

    async function checkVoicevoxConnection() {
        const candidateEndpoints = [];

        if (typeof window !== 'undefined' && window.location && window.location.protocol === 'https:') {
            candidateEndpoints.push(`${window.location.origin}/voicevox`);
        }

        try {
            const customUrl = localStorage.getItem(STORAGE_KEY_CUSTOM_URL);
            if (customUrl && customUrl.trim()) {
                let cu = customUrl.trim();
                if (cu.endsWith('/')) cu = cu.slice(0, -1);
                if (!candidateEndpoints.includes(cu)) candidateEndpoints.push(cu);
            }
        } catch (e) {}

        if (typeof window !== 'undefined' && window.location && window.location.protocol !== 'https:' && window.location.hostname) {
            const host = window.location.hostname;
            if (host && host !== 'localhost' && host !== '127.0.0.1') {
                const remoteHostUrl = `http://${host}:50021`;
                if (!candidateEndpoints.includes(remoteHostUrl)) candidateEndpoints.push(remoteHostUrl);
            }
        }

        if (apiBaseUrl && !candidateEndpoints.includes(apiBaseUrl)) {
            candidateEndpoints.push(apiBaseUrl);
        }

        if (typeof window === 'undefined' || window.location.protocol !== 'https:') {
            if (!candidateEndpoints.includes('http://127.0.0.1:50021')) candidateEndpoints.push('http://127.0.0.1:50021');
            if (!candidateEndpoints.includes('http://localhost:50021')) candidateEndpoints.push('http://localhost:50021');
        }

        for (const url of candidateEndpoints) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 2000);
                const res = await fetch(`${url}/version`, { signal: controller.signal });
                clearTimeout(timeoutId);
                if (res.ok) {
                    voicevoxVersion = await res.json();
                    apiBaseUrl = url;
                    isConnected = true;
                    updateVoicevoxModalStatusUI(true);
                    return true;
                }
            } catch (e) {}
        }

        isConnected = false;
        voicevoxVersion = '';
        updateVoicevoxModalStatusUI(false);
        return false;
    }

    function updateVoicevoxModalStatusUI(online) {
        const lamp = document.getElementById('voicevoxStatusLamp');
        const text = document.getElementById('voicevoxStatusText');
        if (lamp) {
            lamp.className = online ? 'status-lamp online' : 'status-lamp offline';
        }
        if (text) {
            if (online) {
                text.textContent = `VOICEVOX交信良好（Ver ${voicevoxVersion} 稼働中）`;
            } else {
                text.textContent = `VOICEVOX未接続（標準音声フォールバックで朗読可能）`;
            }
        }
    }

    // =========================================================
    // 4. テキスト整形 ＆ 専門読み調律
    // =========================================================

    function sanitizeTextForSpeech(rawText) {
        if (!rawText) return "";
        let text = rawText
            .replace(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "")
            .replace(/[①-⑩❶-❿⭕❌⚠️💡💎⚖️🌱🧱👑📖⚙️🔊]/g, "")
            .replace(/➔/g, "から")
            .replace(/[▼▲△]/g, "")
            .replace(/\s+/g, " ")
            .trim();

        OTHELLO_DICTIONARY.forEach(item => {
            text = text.replace(item.p, item.r);
        });

        return text;
    }

    function splitTextIntoSentences(rawText) {
        if (!rawText) return [];
        const parts = rawText.split(/([。！？\n]+)/);
        const sentences = [];
        for (let i = 0; i < parts.length; i += 2) {
            const main = parts[i] ? parts[i].trim() : "";
            const punct = parts[i + 1] ? parts[i + 1].trim() : "";
            const combined = main + (punct ? punct : "");
            if (combined.length > 0) {
                sentences.push(combined);
            }
        }
        return sentences;
    }

    // =========================================================
    // 5. 音声合成Blob生成 ＆ 先行合成パイプライン
    // =========================================================

    async function synthesizeBlob(text, speakerId, signal) {
        const baseUrl = getApiBaseUrl();
        const sanitized = sanitizeTextForSpeech(text);

        const queryUrl = `${baseUrl}/audio_query?text=${encodeURIComponent(sanitized)}&speaker=${speakerId}`;
        const queryRes = await fetch(queryUrl, { method: "POST", signal });
        if (!queryRes.ok) throw new Error(`Query failed: ${queryRes.status}`);
        const queryJson = await queryRes.json();

        queryJson.speedScale = voiceParams.speed;
        queryJson.pitchScale = voiceParams.pitch;
        queryJson.intonationScale = voiceParams.intonation;

        const synthUrl = `${baseUrl}/synthesis?speaker=${speakerId}`;
        const synthRes = await fetch(synthUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(queryJson),
            signal
        });
        if (!synthRes.ok) throw new Error(`Synthesis failed: ${synthRes.status}`);

        return await synthRes.blob();
    }

    async function playVoicevoxPipeline(fullText, onStart = null, onComplete = null) {
        stopAllAudio();
        if (!fullText || !fullText.trim()) {
            if (typeof onComplete === 'function') onComplete();
            return false;
        }

        const sentences = splitTextIntoSentences(fullText);
        if (sentences.length === 0) {
            if (typeof onComplete === 'function') onComplete();
            return false;
        }

        isPipelineReading = true;
        pipelineAbortController = new AbortController();
        const speakerId = selectedSpeakerId;

        if (typeof onStart === 'function') onStart();

        try {
            let nextBlobPromise = synthesizeBlob(sentences[0], speakerId, pipelineAbortController.signal);
            let currentBlob = await nextBlobPromise;

            for (let i = 0; i < sentences.length; i++) {
                if (!isPipelineReading) break;

                const audioUrl = URL.createObjectURL(currentBlob);
                currentAudio = new Audio(audioUrl);

                if (i + 1 < sentences.length) {
                    nextBlobPromise = synthesizeBlob(sentences[i + 1], speakerId, pipelineAbortController.signal);
                } else {
                    nextBlobPromise = null;
                }

                await new Promise((resolve) => {
                    currentAudio.onended = () => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudio = null;
                        resolve();
                    };
                    currentAudio.onerror = () => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudio = null;
                        resolve();
                    };
                    currentAudio.play().catch(() => resolve());
                });

                if (!isPipelineReading) break;

                if (nextBlobPromise) {
                    currentBlob = await nextBlobPromise;
                }
            }
        } catch (err) {
            // 中断時は静かに終了
        } finally {
            isPipelineReading = false;
            pipelineAbortController = null;
            if (typeof onComplete === 'function') onComplete();
        }

        return true;
    }

    function playWebSpeechFallback(fullText, onStart = null, onComplete = null) {
        stopAllAudio();
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
            if (typeof onComplete === 'function') onComplete();
            return;
        }

        const cleanText = sanitizeTextForSpeech(fullText);
        if (!cleanText.trim()) {
            if (typeof onComplete === 'function') onComplete();
            return;
        }

        isPipelineReading = true;
        if (typeof onStart === 'function') onStart();

        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.lang = 'ja-JP';
        utter.rate = 1.05;
        utter.pitch = 1.0;

        utter.onend = () => {
            isPipelineReading = false;
            if (typeof onComplete === 'function') onComplete();
        };
        utter.onerror = () => {
            isPipelineReading = false;
            if (typeof onComplete === 'function') onComplete();
        };

        window.speechSynthesis.speak(utter);
    }

    function speakLectureText(fullText, onStart = null, onComplete = null) {
        if (isConnected) {
            playVoicevoxPipeline(fullText, onStart, onComplete).catch(() => {
                playWebSpeechFallback(fullText, onStart, onComplete);
            });
        } else {
            playWebSpeechFallback(fullText, onStart, onComplete);
        }
    }

    function stopAllAudio() {
        isPipelineReading = false;
        if (pipelineAbortController) {
            pipelineAbortController.abort();
            pipelineAbortController = null;
        }
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
            currentAudio = null;
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    }

    // =========================================================
    // 6. 単発試聴機能
    // =========================================================

    async function playSampleVoice(speakerId = null) {
        const id = speakerId || selectedSpeakerId;
        const char = VOICEVOX_CHARACTERS.find(c => c.id === id) || VOICEVOX_CHARACTERS[0];
        const sampleText = `${char.name}と申します。${char.greeting}`;

        stopAllAudio();

        if (!isConnected) {
            playWebSpeechFallback(sampleText);
            return;
        }

        try {
            const blob = await synthesizeBlob(sampleText, id);
            const audioUrl = URL.createObjectURL(blob);
            currentAudio = new Audio(audioUrl);
            currentAudio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                currentAudio = null;
            };
            currentAudio.onerror = () => {
                URL.revokeObjectURL(audioUrl);
                currentAudio = null;
            };
            currentAudio.play().catch(() => {});
        } catch (e) {
            playWebSpeechFallback(sampleText);
        }
    }

    // =========================================================
    // 7. 音声設定モーダルUIレンダリング
    // =========================================================

    function renderSpeakerCardsUI() {
        const container = document.getElementById('voicevoxCharGrid');
        if (!container) return;

        container.innerHTML = '';
        VOICEVOX_CHARACTERS.forEach(char => {
            const isSelected = (char.id === selectedSpeakerId);
            const card = document.createElement('div');
            card.className = `voicevox-char-card ${isSelected ? 'active' : ''}`;
            card.dataset.id = char.id;
            card.innerHTML = `
                <div class="voicevox-char-role">${char.role}</div>
                <div class="voicevox-char-name">${char.name}</div>
            `;
            card.addEventListener('click', () => {
                selectSpeaker(char.id);
            });
            container.appendChild(card);
        });

        updateSelectedSpeakerPreview();
    }

    function selectSpeaker(id) {
        saveSelectedSpeaker(id);
        renderSpeakerCardsUI();
        playSampleVoice(id);
    }

    function updateSelectedSpeakerPreview() {
        const nameDisp = document.getElementById('voiceSpeakerNameDisp');
        const roleDisp = document.getElementById('voiceSpeakerRoleDisp');
        const char = VOICEVOX_CHARACTERS.find(c => c.id === selectedSpeakerId) || VOICEVOX_CHARACTERS[0];
        if (nameDisp) nameDisp.textContent = char.name;
        if (roleDisp) roleDisp.textContent = `【${char.role}】`;
    }

    // =========================================================
    // 8. 公開インターフェース
    // =========================================================

    const OTHELLO_VOICEVOX = {
        CHARACTERS: VOICEVOX_CHARACTERS,
        isConnected: () => isConnected,
        isReading: () => isPipelineReading,
        checkConnection: checkVoicevoxConnection,
        speakLectureText,
        stopAllAudio,
        playSampleVoice,
        getSelectedSpeakerId: () => selectedSpeakerId,
        selectSpeaker,
        renderSpeakerCardsUI,
        updateSelectedSpeakerPreview
    };

    global.OTHELLO_VOICEVOX = OTHELLO_VOICEVOX;

    // 起動時の初期接続検証
    if (typeof window !== 'undefined') {
        window.addEventListener('DOMContentLoaded', () => {
            checkVoicevoxConnection();
        });
    }

})(typeof window !== 'undefined' ? window : this);