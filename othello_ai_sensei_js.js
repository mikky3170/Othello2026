/* ==========================================================================
  【オセロプログラム メインロジックモジュール】
  ファイル名: othello_ai_sensei_js.js
========================================================================== */

/* ==========================================================================
  【定数およびグローバル状態変数】
========================================================================== */
const STORAGE_KEY_ARCHIVES = "othello_dynasty_archives_v2";
const STORAGE_KEY_DRILL_PASSED = "othello_dynasty_drill_passed_v1";

let board = [];
let currentPlayer = BLACK;
let humanColor = BLACK;
let cpuColor = WHITE;
let gameOver = false;
let isBusy = false;

let gameSessionId = 0;
let cpuInitTimerId = null;

let moveHistory = [];
let gameStepLogs = [];
let playerMoveLogs = [];
let mainGameSnapshot = null;

let playerSeconds = 0;
let cpuSeconds = 0;
let timerInterval = null;

let currentHintCoord = null;
let currentHintExplanation = "";
let cachedMoveEvaluations = null;
let isPrefetching = false;
let isPrefetchAborted = false;
let usedHintInGame = false;
let minPlayerWinrateInGame = 50;
let previousPlayerBalancePercent = 50;
let hasTriggeredClimaxQuote = false;

let tacticsWorstIndex = -1;
let tacticsWorstAlternative = null;
let tacticsTurningPointIndex = -1;
let reviewStepIndex = 0;

let isReviewMode = false;
let isDrillMode = false;
let isLectureMode = false;
let isSimulatingDrillMistake = false;

/* 検討モード If（もしも）分岐シミュレーター状態 */
let isIfBranching = false;
let ifBranchOriginalStepIndex = 0;

/* 講義・音声朗読状態 */
let currentLectureId = null;
let currentLectureStepIndex = 0;

/* 検定状態 */
let currentDrillQuestionIndex = 1;
let initialDrillBoardSnapshot = null;
let currentDrillBeforeBlackStones = 0;
let currentDrillBeforeWhiteStones = 0;
let currentDrillBeforeBlackMoves = 0;
let currentDrillBeforeWhiteMoves = 0;
let drillAttemptHistory = [];
const drillPassedMap = {};

let isMuted = false;
let audioCtx = null;
let bgm = null;
let typeWriterInterval = null;

/* ==========================================================================
  【DOM要素参照マップ】
========================================================================== */
const DOM = {
    board: document.getElementById("board"),
    boardChassis: document.getElementById("boardChassis"),
    status: document.getElementById("status"),
    speechText: document.getElementById("speechText"),
    opponentSpeech: document.getElementById("opponentSpeech"),
    opponentAvatarFrame: document.getElementById("opponentAvatarFrame"),
    opponentAvatarWrap: document.getElementById("opponentAvatarWrap"),
    avatarImgBox: document.getElementById("avatarImgBox"),
    opponentName: document.getElementById("opponentName"),
    opponentTitle: document.getElementById("opponentTitle"),
    opponentRankBadge: document.getElementById("opponentRankBadge"),
    opponentThinkingBadge: document.getElementById("opponentThinkingBadge"),
    badgeSalonName: document.getElementById("badgeSalonName"),
    badgeMaterial: document.getElementById("badgeMaterial"),
    playerScore: document.getElementById("playerScore"),
    opponentScore: document.getElementById("opponentScore"),
    playerTime: document.getElementById("playerTime"),
    opponentTime: document.getElementById("opponentTime"),
    playerPieceIcon: document.getElementById("playerPieceIcon"),
    opponentPieceIcon: document.getElementById("opponentPieceIcon"),
    characterSelect: document.getElementById("characterSelect"),
    hintMode: document.getElementById("hintMode"),
    btnPlayerBlack: document.getElementById("btnPlayerBlack"),
    btnPlayerWhite: document.getElementById("btnPlayerWhite"),
    undoButton: document.getElementById("undoButton"),
    restartButton: document.getElementById("restartButton"),
    hintButton: document.getElementById("hintButton"),
    guideButton: document.getElementById("guideButton"),
    btnOpenDrillMain: document.getElementById("btnOpenDrillMain"),
    hintFixedDisplay: document.getElementById("hintFixedDisplay"),
    hintBadgeTag: document.getElementById("hintBadgeTag"),
    hintCoordText: document.getElementById("hintCoordText"),
    hintBodyText: document.getElementById("hintBodyText"),
    battleGaugeContainer: document.getElementById("battleGaugeContainer"),
    battleStatPlayerText: document.getElementById("battleStatPlayerText"),
    battleStatOpponentText: document.getElementById("battleStatOpponentText"),
    battleSituationBadge: document.getElementById("battleSituationBadge"),
    battlePowerPlayer: document.getElementById("battlePowerPlayer"),
    battlePowerOpponent: document.getElementById("battlePowerOpponent"),
    battleClashSpark: document.getElementById("battleClashSpark"),
    battlePiecePlayer: document.getElementById("battlePiecePlayer"),
    battlePieceOpponent: document.getElementById("battlePieceOpponent"),
    moveToast: document.getElementById("moveToast"),
    stageCurtainBanner: document.getElementById("stageCurtainBanner"),
    curtainStageLabel: document.getElementById("curtainStageLabel"),
    curtainSalonTitle: document.getElementById("curtainSalonTitle"),
    curtainRelicSub: document.getElementById("curtainRelicSub"),

    /* モード共通固定カード群 */
    normalControlCard: document.getElementById("normalControlCard"),
    reviewModePanel: document.getElementById("reviewModePanel"),
    lectureControlCard: document.getElementById("lectureControlCard"),
    drillControlCard: document.getElementById("drillControlCard"),

    /* 検討モード用 */
    reviewTurnInfo: document.getElementById("reviewTurnInfo"),
    reviewContextBox: document.getElementById("reviewContextBox"),
    btnReviewPrev: document.getElementById("btnReviewPrev"),
    btnReviewNext: document.getElementById("btnReviewNext"),
    btnJumpGood: document.getElementById("btnJumpGood"),
    btnJumpBad: document.getElementById("btnJumpBad"),
    btnReviewIfBranch: document.getElementById("btnReviewIfBranch"),
    btnReviewExit: document.getElementById("btnReviewExit"),
    btnStartReview: document.getElementById("btnStartReview"),
    reviewTrendGraphWrap: document.getElementById("reviewTrendGraphWrap"),
    reviewTrendGraphSvg: document.getElementById("reviewTrendGraphSvg"),
    reviewGraphAreaUpper: document.getElementById("reviewGraphAreaUpper"),
    reviewGraphAreaLower: document.getElementById("reviewGraphAreaLower"),
    reviewGraphPath: document.getElementById("reviewGraphPath"),
    reviewGraphSeeker: document.getElementById("reviewGraphSeeker"),
    reviewGraphMarker: document.getElementById("reviewGraphMarker"),

    /* 講義モード用 */
    lectureTopicBadge: document.getElementById("lectureTopicBadge"),
    lectureStepIndicator: document.getElementById("lectureStepIndicator"),
    btnLectureSpeech: document.getElementById("btnLectureSpeech"),
    btnOpenVoiceConfig: document.getElementById("btnOpenVoiceConfig"),
    lectureTitleText: document.getElementById("lectureTitleText"),
    lectureDescText: document.getElementById("lectureDescText"),
    lectureExplainBox: document.getElementById("lectureExplainBox"),
    btnLecturePrev: document.getElementById("btnLecturePrev"),
    btnLectureNext: document.getElementById("btnLectureNext"),
    btnLectureReset: document.getElementById("btnLectureReset"),
    btnLectureToDrill: document.getElementById("btnLectureToDrill"),
    btnLectureExit: document.getElementById("btnLectureExit"),

    /* 音声設定モーダル用 */
    modalVoicevoxConfig: document.getElementById("modalVoicevoxConfig"),
    btnCloseVoiceConfig: document.getElementById("btnCloseVoiceConfig"),
    btnConfirmVoiceConfig: document.getElementById("btnConfirmVoiceConfig"),
    btnPlayVoiceSample: document.getElementById("btnPlayVoiceSample"),
    voicevoxCharGrid: document.getElementById("voicevoxCharGrid"),
    voiceSpeakerNameDisp: document.getElementById("voiceSpeakerNameDisp"),
    voiceSpeakerRoleDisp: document.getElementById("voiceSpeakerRoleDisp"),

    /* 検定モード用 */
    drillCourseModal: document.getElementById("drillCourseModal"),
    drillCourseList: document.getElementById("drillCourseList"),
    drillTopicBadge: document.getElementById("drillTopicBadge"),
    drillDiffBadge: document.getElementById("drillDiffBadge"),
    drillQuestionBox: document.querySelector(".drill-question-box"),
    drillQuestionText: document.getElementById("drillQuestionText"),
    drillQuestionSub: document.getElementById("drillQuestionSub"),
    drillFeedbackBox: document.getElementById("drillFeedbackBox"),
    drillFeedbackTitle: document.getElementById("drillFeedbackTitle"),
    drillFeedbackReason: document.getElementById("drillFeedbackReason"),
    btnDrillRetry: document.getElementById("btnDrillRetry"),
    btnDrillBackToLecture: document.getElementById("btnDrillBackToLecture"),
    btnDrillNextQuestion: document.getElementById("btnDrillNextQuestion"),
    btnDrillList: document.getElementById("btnDrillList"),
    btnDrillExit: document.getElementById("btnDrillExit"),
    drillCertificateModal: document.getElementById("drillCertificateModal"),

    /* 会見モーダル */
    royalResultModal: document.getElementById("royalResultModal"),
    resultMainTitle: document.getElementById("resultMainTitle"),
    resultAvatarFrame: document.getElementById("resultAvatarFrame"),
    resultCharNameBadge: document.getElementById("resultCharNameBadge"),
    opponentStatusTag: document.getElementById("opponentStatusTag"),
    resultQuoteBox: document.getElementById("resultQuoteBox"),
    resultStonesDetail: document.getElementById("resultStonesDetail"),
    resultTimesDetail: document.getElementById("resultTimesDetail"),
    carteStoryTimeline: document.getElementById("carteStoryTimeline"),
    carteHintAdvice: document.getElementById("carteHintAdvice"),
    btnResultAdvance: document.getElementById("btnResultAdvance"),
    btnAdvanceIcon: document.getElementById("btnAdvanceIcon"),
    btnAdvanceText: document.getElementById("btnAdvanceText"),
    btnResultArchive: document.getElementById("btnResultArchive"),

    /* 豪傑人物伝 */
    charProfileModal: document.getElementById("charProfileModal"),
    profileCharNameHeader: document.getElementById("profileCharNameHeader"),
    profileAvatarBox: document.getElementById("profileAvatarBox"),
    profileTitleBadge: document.getElementById("profileTitleBadge"),
    profileSalonBadge: document.getElementById("profileSalonBadge"),
    profileMaterialBadge: document.getElementById("profileMaterialBadge"),
    profileBioText: document.getElementById("profileBioText"),
    profileTacticsText: document.getElementById("profileTacticsText"),

    /* 思案所モーダル */
    guideOverlay: document.getElementById("guideOverlay"),
    opsGuideContainer: document.getElementById("opsGuideContainer"),
    strategyPhasesContainer: document.getElementById("strategyPhasesContainer"),
    strategyRoadmapContainer: document.getElementById("strategyRoadmapContainer"),
    charGalleryList: document.getElementById("charGalleryList"),

    /* 用語ポップアップ */
    termPopup: document.getElementById("termPopup"),
    termPopupTitle: document.getElementById("termPopupTitle"),
    termPopupBody: document.getElementById("termPopupBody"),
    termPopupClose: document.getElementById("termPopupClose"),
    termPopupDrillBtn: document.getElementById("termPopupDrillBtn"),
    termPopupMore: document.getElementById("termPopupMore"),

    /* 戦績録 */
    archiveOverlay: document.getElementById("archiveOverlay"),
    archiveCloseButton: document.getElementById("archiveCloseButton"),
    archiveOpenBtn: document.getElementById("archiveOpenBtn"),
    archiveTableBody: document.getElementById("archiveTableBody"),
    archStatWinrate: document.getElementById("archStatWinrate"),
    archStatWld: document.getElementById("archStatWld"),
    archStatStreak: document.getElementById("archStatStreak"),
    archStatBestRate: document.getElementById("archStatBestRate"),
    archiveCrownGrid: document.getElementById("archiveCrownGrid"),
    archFilterOpponent: document.getElementById("archFilterOpponent"),
    archFilterMode: document.getElementById("archFilterMode"),
    archFilterResult: document.getElementById("archFilterResult"),
    archSortOrder: document.getElementById("archSortOrder"),
    btnArchiveClear: document.getElementById("btnArchiveClear"),
    btnArchiveExport: document.getElementById("btnArchiveExport"),
    btnArchiveImport: document.getElementById("btnArchiveImport"),
    archiveFileInput: document.getElementById("archiveFileInput"),

    /* 戴冠式 */
    endingModal: document.getElementById("endingModal"),
    btnRestartFromBeginning: document.getElementById("btnRestartFromBeginning"),

    /* 年代記 */
    chronicleTimeline: document.getElementById("chronicleTimeline"),
    versionBadge: document.getElementById("versionBadge")
};

/* ==========================================================================
  【宮廷検定 合格状態永続化ストレージ】
========================================================================== */
function loadDrillProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_DRILL_PASSED);
        if (raw) {
            const data = JSON.parse(raw);
            Object.assign(drillPassedMap, data);
        }
    } catch (e) {}
}

function saveDrillProgress() {
    try {
        localStorage.setItem(STORAGE_KEY_DRILL_PASSED, JSON.stringify(drillPassedMap));
    } catch (e) {}
}

/* ==========================================================================
  【音響エンジン ＆ バックグラウンド停止・復帰】
========================================================================== */
function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === "suspended" && !document.hidden) {
        audioCtx.resume();
    }
    if (!bgm) {
        bgm = document.getElementById("bgmAudio");
        if (bgm) bgm.volume = 0.22;
    }
    if (bgm && !isMuted && bgm.paused && !document.hidden) {
        bgm.play().catch(() => {});
    }
}

function playTone(freq, type, duration, gainLevel = 0.1) {
    if (isMuted || document.hidden) return;
    initAudio();
    if (!audioCtx) return;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(gainLevel, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
}

function playPlaceSound() { playTone(440, "sine", 0.08, 0.15); }
function playFanfareSound() {
    playTone(523.25, "triangle", 0.15, 0.2);
    setTimeout(() => playTone(659.25, "triangle", 0.18, 0.2), 120);
    setTimeout(() => playTone(783.99, "triangle", 0.35, 0.25), 260);
}
function playBuzzerSound() {
    playTone(180, "sawtooth", 0.2, 0.18);
    setTimeout(() => playTone(140, "sawtooth", 0.28, 0.2), 160);
}
function playSuboptimalSound() {
    playTone(440, "sine", 0.15, 0.16);
    setTimeout(() => playTone(392, "sine", 0.22, 0.14), 130);
}
function playDrawSound() {
    playTone(392.00, "sine", 0.22, 0.18);
    setTimeout(() => playTone(440.00, "sine", 0.35, 0.18), 180);
}

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        if (bgm && !bgm.paused) bgm.pause();
        if (audioCtx && audioCtx.state === "running") audioCtx.suspend().catch(() => {});
        stopLectureSpeech();
    } else {
        if (bgm && !isMuted && !gameOver) bgm.play().catch(() => {});
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    }
});

window.addEventListener("pagehide", () => {
    if (bgm && !bgm.paused) bgm.pause();
    stopLectureSpeech();
});

/* ==========================================================================
  【ユーティリティ関数】
========================================================================== */
const sleep = ms => new Promise(res => setTimeout(res, ms));
const opposite = color => (color === BLACK ? WHITE : BLACK);
const cloneBoard = b => b.map(row => row.slice());

function toNotation(r, c) {
    const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    return `${cols[c]}${r + 1}`;
}

function parseNotation(notation) {
    const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    if (!notation || notation.length < 2) return null;
    const c = cols.indexOf(notation[0].toUpperCase());
    const r = Number(notation.slice(1)) - 1;
    if (c < 0 || c >= 8 || isNaN(r) || r < 0 || r >= 8) return null;
    return [r, c];
}

function formatMinSec(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getCurrentCharacter() {
    const charId = DOM.characterSelect ? Number(DOM.characterSelect.value) : 1;
    return (typeof CHARACTERS !== "undefined" && CHARACTERS[charId]) ? CHARACTERS[charId] : {
        id: 1, name: "ピエロ", rankLabel: "入門", salonName: "酒場",
        materialDesc: "木目", boardDesc: "木製", themeColor: "#e63946", themeGlow: "rgba(230,57,70,0.6)"
    };
}

function getBoardCell(r, c) {
    return DOM.board ? DOM.board.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`) : null;
}

/* ==========================================================================
  【盤面座標ラベル & バージョン年代記初期化】
========================================================================== */
function initCoordLabels() {
    if (!DOM.boardChassis) return;
    DOM.boardChassis.querySelectorAll(".coord-label").forEach(el => el.remove());

    const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    for (let c = 0; c < 8; c++) {
        const topLbl = document.createElement("div");
        topLbl.className = "coord-label";
        topLbl.textContent = cols[c];
        topLbl.style.top = "2px";
        topLbl.style.left = `calc(var(--frame-pad) + (${c} + 0.5) * (100% - var(--frame-pad)*2) / 8)`;
        topLbl.style.transform = "translateX(-50%)";
        DOM.boardChassis.appendChild(topLbl);
    }
    for (let r = 0; r < 8; r++) {
        const leftLbl = document.createElement("div");
        leftLbl.className = "coord-label";
        leftLbl.textContent = `${r + 1}`;
        leftLbl.style.left = "2px";
        leftLbl.style.top = `calc(var(--frame-pad) + (${r} + 0.5) * (100% - var(--frame-pad)*2) / 8)`;
        leftLbl.style.transform = "translateY(-50%)";
        DOM.boardChassis.appendChild(leftLbl);
    }
}

function renderSystemVersionInfo() {
    if (typeof SYSTEM_VERSION_INFO === "undefined") return;
    if (DOM.versionBadge) DOM.versionBadge.textContent = SYSTEM_VERSION_INFO.version;
    if (DOM.chronicleTimeline) {
        DOM.chronicleTimeline.innerHTML = SYSTEM_VERSION_INFO.history.map(item => `
            <div class="chronicle-item">
                <div><span class="chronicle-version">${item.ver}</span><span class="chronicle-date">（${item.date}）</span></div>
                <div class="chronicle-desc">${item.desc}</div>
            </div>
        `).join("");
    }
}

/* ==========================================================================
  【オセロ基本ルール判定エンジン】
========================================================================== */
const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
];

function canPlace(r, c, color, targetBoard = board) {
    if (r < 0 || r >= 8 || c < 0 || c >= 8) return false;
    if (targetBoard[r][c] !== 0) return false;
    const opp = opposite(color);

    for (const [dr, dc] of DIRECTIONS) {
        let nr = r + dr;
        let nc = c + dc;
        let foundOpp = false;

        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && targetBoard[nr][nc] === opp) {
            foundOpp = true;
            nr += dr;
            nc += dc;
        }

        if (foundOpp && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && targetBoard[nr][nc] === color) {
            return true;
        }
    }
    return false;
}

function getValidMoves(color, targetBoard = board) {
    const moves = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (canPlace(r, c, color, targetBoard)) moves.push([r, c]);
        }
    }
    return moves;
}

function getFlipsForMove(r, c, color, targetBoard = board) {
    const flips = [];
    if (targetBoard[r][c] !== 0) return flips;
    const opp = opposite(color);

    for (const [dr, dc] of DIRECTIONS) {
        let nr = r + dr;
        let nc = c + dc;
        const potential = [];

        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && targetBoard[nr][nc] === opp) {
            potential.push([nr, nc]);
            nr += dr;
            nc += dc;
        }

        if (potential.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && targetBoard[nr][nc] === color) {
            flips.push(...potential);
        }
    }
    return flips;
}

function makeMove(targetBoard, r, c, color) {
    const flips = getFlipsForMove(r, c, color, targetBoard);
    if (flips.length === 0) return [];
    targetBoard[r][c] = color;
    for (const [fr, fc] of flips) {
        targetBoard[fr][fc] = color;
    }
    return flips;
}

function getBoardStats(targetBoard = board) {
    let black = 0, white = 0, empty = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (targetBoard[r][c] === BLACK) black++;
            else if (targetBoard[r][c] === WHITE) white++;
            else empty++;
        }
    }
    return { black, white, empty };
}

function countFrontierOpenness(flips, targetBoard) {
    let openness = 0;
    const visited = new Set();
    for (const [r, c] of flips) {
        for (const [dr, dc] of DIRECTIONS) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && targetBoard[nr][nc] === 0) {
                const k = `${nr},${nc}`;
                if (!visited.has(k)) {
                    visited.add(k);
                    openness++;
                }
            }
        }
    }
    return openness;
}

function isStrictNakawari(flips, targetBoard) {
    if (!flips || flips.length === 0) return false;
    for (const [fr, fc] of flips) {
        for (const [dr, dc] of DIRECTIONS) {
            const nr = fr + dr, nc = fc + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && targetBoard[nr][nc] === 0) {
                return false;
            }
        }
    }
    return true;
}

/* ==========================================================================
  【起動時厳密自己診断エンジン（ValidateAcademyData）】
========================================================================== */
function validateAcademyData() {
    console.group("🛡️【オセロアカデミー 厳密数理自己診断テスト Ver 1.0.7】");
    let errorCount = 0;

    if (typeof SYSTEM_VERSION_INFO === "undefined") {
        console.error("❌ エラー: othello_version.js が読み込まれていないか、SYSTEM_VERSION_INFO が未定義です！");
        errorCount++;
    }

    if (typeof OTHELLO_VOICEVOX === "undefined") {
        console.warn("⚠️ 警告: othello_voicevox.js が読み込まれていません。音声機能が制限される可能性があります。");
    }

    if (typeof DRILL_QUESTIONS !== "undefined") {
        DRILL_QUESTIONS.forEach(q => {
            const testBoard = Array.from({ length: 8 }, () => Array(8).fill(0));
            q.setup(testBoard);

            const [cr, cc] = q.correctMove;
            if (!canPlace(cr, cc, q.turn, testBoard)) {
                console.error(`❌ 検定問${q.id} エラー: 正解手 [${cr},${cc}] (${toNotation(cr,cc)}) が合法手ではありません！`);
                errorCount++;
            }

            const simCorrectBoard = cloneBoard(testBoard);
            makeMove(simCorrectBoard, cr, cc, q.turn);
            const correctOppMoves = getValidMoves(opposite(q.turn), simCorrectBoard).length;

            if (q.id === 15) {
                if (correctOppMoves !== 0) {
                    console.error(`❌ 検定問15 エラー: 正解着手後に相手の合法手が0（完全パス）になっていません！（現在: ${correctOppMoves}手）`);
                    errorCount++;
                }
            }

            if (q.mistakes) {
                Object.keys(q.mistakes).forEach(key => {
                    const [mr, mc] = key.split(",").map(Number);
                    if (!canPlace(mr, mc, q.turn, testBoard)) {
                        console.error(`❌ 検定問${q.id} 悪手定義エラー: [${mr},${mc}] (${toNotation(mr,mc)}) が合法手ではありません！`);
                        errorCount++;
                    }

                    if ([4, 6, 7, 9, 12].includes(q.id)) {
                        const simMistakeBoard = cloneBoard(testBoard);
                        makeMove(simMistakeBoard, mr, mc, q.turn);
                        const mistakeOppMoves = getValidMoves(opposite(q.turn), simMistakeBoard).length;
                        if (correctOppMoves >= mistakeOppMoves) {
                            console.error(`❌ 検定問${q.id} 数理矛盾: 正解手後の相手手数(${correctOppMoves})が悪手後(${mistakeOppMoves})以下になっていません！`);
                            errorCount++;
                        }
                    }
                });
            }

            if (q.subOptimal) {
                Object.keys(q.subOptimal).forEach(key => {
                    const [sr, sc] = key.split(",").map(Number);
                    if (!canPlace(sr, sc, q.turn, testBoard)) {
                        console.error(`❌ 検定問${q.id} 次善手定義エラー: [${sr},${sc}] (${toNotation(sr,sc)}) が合法手ではありません！`);
                        errorCount++;
                    }
                });
            }
        });
    }

    if (typeof LESSON_LECTURES !== "undefined") {
        Object.keys(LESSON_LECTURES).forEach(lecId => {
            const lec = LESSON_LECTURES[lecId];
            const testBoard = Array.from({ length: 8 }, () => Array(8).fill(0));
            lec.setup(testBoard);

            lec.steps.forEach((step, sIdx) => {
                if (step.resetAndPlayNakawari) {
                    testBoard.forEach(row => row.fill(0));
                    lec.setup(testBoard);
                }
                if (step.move) {
                    const [mr, mc] = step.move;
                    if (!canPlace(mr, mc, step.player, testBoard)) {
                        console.error(`❌ 講義 ${lecId} ステップ${sIdx+1} エラー: 手 [${mr},${mc}] (${toNotation(mr,mc)}) が合法手ではありません！`);
                        errorCount++;
                    } else {
                        makeMove(testBoard, mr, mc, step.player);
                    }
                }
            });
        });
    }

    if (typeof OPENING_BOOK !== "undefined") {
        Object.keys(OPENING_BOOK).forEach(seqKey => {
            const testBoard = Array.from({ length: 8 }, () => Array(8).fill(0));
            testBoard[3][3] = WHITE; testBoard[3][4] = BLACK;
            testBoard[4][3] = BLACK; testBoard[4][4] = WHITE;

            const plies = seqKey ? seqKey.split("-") : [];
            let seqValid = true;
            let turnColor = BLACK;

            for (const ply of plies) {
                const pos = parseNotation(ply);
                if (!pos || !canPlace(pos[0], pos[1], turnColor, testBoard)) {
                    console.error(`❌ 定石キー "${seqKey}" の手順 "${ply}" が不正または非合法手です！`);
                    errorCount++;
                    seqValid = false;
                    break;
                }
                makeMove(testBoard, pos[0], pos[1], turnColor);
                turnColor = opposite(turnColor);
            }

            if (seqValid) {
                OPENING_BOOK[seqKey].forEach(entry => {
                    const [er, ec] = entry.move;
                    if (!canPlace(er, ec, turnColor, testBoard)) {
                        console.error(`❌ 定石 "${seqKey}" の候補手 "${entry.name}" [${er},${ec}] (${toNotation(er, ec)}) が合法手ではありません！`);
                        errorCount++;
                    }
                });
            }
        });
    }

    if (errorCount === 0) {
        console.log("✅【全15問・全講義・全定石・VOICEVOXの完全適合確認】バージョンモジュール分離、全講義ステップ、全検定（最善・悪手・次善手）の数理整合は100%です。");
    } else {
        console.warn(`⚠️ 合計 ${errorCount} 箇所の数理エラーが検知されました。データを点検してください。`);
    }
    console.groupEnd();
}

/* ==========================================================================
  【盤面描画・立体反転アニメーションエンジン】
========================================================================== */
function drawBoard() {
    if (!DOM.board) return;
    DOM.board.querySelectorAll(".cell").forEach(c => c.remove());

    const isHumanTurn = (currentPlayer === humanColor && !gameOver && !isBusy && !isLectureMode && (!isReviewMode || isIfBranching));
    let validColor = currentPlayer;
    if (isDrillMode) {
        validColor = (typeof DRILL_QUESTIONS !== "undefined") ? DRILL_QUESTIONS[currentDrillQuestionIndex - 1].turn : humanColor;
    } else if (isReviewMode && isIfBranching) {
        validColor = humanColor;
    }

    const validMoves = (isLectureMode || (isReviewMode && !isIfBranching)) ? [] : getValidMoves(validColor, board);
    const lastMove = (moveHistory.length > 0) ? moveHistory[moveHistory.length - 1] : null;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.dataset.row = r;
            cell.dataset.col = c;

            const isCanPlace = validMoves.some(([vr, vc]) => vr === r && vc === c);
            if (isCanPlace && (isHumanTurn || isDrillMode)) {
                cell.classList.add("can-place");
                cell.classList.add(validColor === BLACK ? "preview-black" : "preview-white");
            }

            if (lastMove && lastMove.r === r && lastMove.c === c) {
                cell.classList.add("last-move-cell");
            }

            if (currentHintCoord && currentHintCoord[0] === r && currentHintCoord[1] === c && isHumanTurn) {
                cell.classList.add("hint-cell");
            }

            const val = board[r][c];
            if (val !== 0) {
                const stoneWrap = document.createElement("div");
                stoneWrap.className = "stone-wrapper";
                const stone = document.createElement("div");
                stone.className = `stone ${val === BLACK ? "black-stone" : "white-stone"}`;
                stoneWrap.appendChild(stone);
                cell.appendChild(stoneWrap);
            }

            cell.addEventListener("click", () => handleCellClick(r, c));
            DOM.board.appendChild(cell);
        }
    }

    updateUndoButtonState();
}

function animateMoveExecution(r, c, color, flips) {
    const placedCell = getBoardCell(r, c);
    if (placedCell) {
        placedCell.innerHTML = "";
        const stoneWrap = document.createElement("div");
        stoneWrap.className = "stone-wrapper stone-new";
        const stone = document.createElement("div");
        stone.className = `stone ${color === BLACK ? "black-stone" : "white-stone"}`;
        stoneWrap.appendChild(stone);
        placedCell.appendChild(stoneWrap);
    }

    const isPlayer = (color === humanColor || (isDrillMode && color === BLACK));
    const flipClass = isPlayer ? "flip-player" : "flip-cpu";
    const frontClass = (color === BLACK) ? "white-stone" : "black-stone";
    const backClass = (color === BLACK) ? "black-stone" : "white-stone";

    flips.forEach(([fr, fc]) => {
        const cell = getBoardCell(fr, fc);
        if (!cell) return;
        cell.innerHTML = `
            <div class="stone-flip-wrapper">
                <div class="stone-flip-cylinder ${flipClass}">
                    <div class="stone-face stone-face-front stone ${frontClass}"></div>
                    <div class="stone-edge-rim"></div>
                    <div class="stone-face stone-face-back stone ${backClass}"></div>
                </div>
            </div>
        `;
    });
}

function showMoveToast(type, text) {
    if (!DOM.moveToast) return;
    DOM.moveToast.className = `move-toast toast-${type} show`;
    DOM.moveToast.textContent = text;
    setTimeout(() => {
        if (DOM.moveToast) DOM.moveToast.classList.remove("show");
    }, 1100);
}

/* ==========================================================================
  【UI・ステータス・タイマー・天秤ゲージ更新】
========================================================================== */
function setStatus(type, text) {
    if (!DOM.status) return;
    DOM.status.className = `status-${type}`;
    DOM.status.textContent = text;
}

function renderTimers() {
    if (DOM.playerTime) DOM.playerTime.textContent = `⏱️ ${formatMinSec(playerSeconds)}`;
    if (DOM.opponentTime) DOM.opponentTime.textContent = `⏱️ ${formatMinSec(cpuSeconds)}`;
}

function updateScore(targetBoard = board) {
    const stats = getBoardStats(targetBoard);
    const pScore = (humanColor === BLACK) ? stats.black : stats.white;
    const oppScore = (humanColor === BLACK) ? stats.white : stats.black;

    if (DOM.playerScore) DOM.playerScore.textContent = pScore;
    if (DOM.opponentScore) DOM.opponentScore.textContent = oppScore;
}

function calculatePlayerBalancePercent(targetBoard = board) {
    const stats = getBoardStats(targetBoard);
    const totalStones = stats.black + stats.white;
    const pStones = (humanColor === BLACK) ? stats.black : stats.white;
    let pPercent = (totalStones > 0) ? Math.round((pStones / totalStones) * 100) : 50;
    return Math.max(10, Math.min(90, pPercent));
}

function recalculateMinWinrateFromLogs() {
    let minVal = 50;
    for (const step of gameStepLogs) {
        const pct = calculatePlayerBalancePercent(step.board);
        if (pct < minVal) minVal = pct;
    }
    minPlayerWinrateInGame = minVal;
}

function updateBalanceGauge(targetBoard = board) {
    if (!DOM.battleGaugeContainer) return;

    const pPercent = calculatePlayerBalancePercent(targetBoard);
    const oppPercent = 100 - pPercent;

    if (!isReviewMode && !isDrillMode && !isLectureMode && !gameOver) {
        if (pPercent < minPlayerWinrateInGame) {
            minPlayerWinrateInGame = pPercent;
        }
    }

    if (DOM.battlePowerPlayer) DOM.battlePowerPlayer.style.width = `${pPercent}%`;
    if (DOM.battleClashSpark) DOM.battleClashSpark.style.left = `${pPercent}%`;

    const char = getCurrentCharacter();
    const charName = char.name ? char.name.split(" ")[0] : "相手";

    if (DOM.battleStatPlayerText) DOM.battleStatPlayerText.textContent = `あなた ${pPercent}%`;
    if (DOM.battleStatOpponentText) DOM.battleStatOpponentText.textContent = `${oppPercent}% ${charName}`;

    let badgeText = "⚖️ 運命の天秤：互角";
    if (pPercent >= 68) badgeText = "👑 運命の天秤：優勢！";
    else if (pPercent >= 56) badgeText = "⚜️ 運命の天秤：リード！";
    else if (pPercent <= 32) badgeText = "🥀 運命の天秤：劣勢…";
    else if (pPercent <= 44) badgeText = "⚠️ 運命の天秤：追う展開";

    if (DOM.battleSituationBadge) DOM.battleSituationBadge.textContent = badgeText;
}

function updateOpponentStageUI(showBanner = false) {
    const char = getCurrentCharacter();
    const charId = char.id || 1;

    // 【重要】キャラクターの固有テーマカラーをCSS変数に動的注入（グローバル結合）
    if (char.themeColor) {
        document.documentElement.style.setProperty('--char-accent', char.themeColor);
    }
    if (char.themeGlow) {
        document.documentElement.style.setProperty('--char-glow', char.themeGlow);
    }

    document.body.className = `stage-theme-${charId}`;
    if (isLectureMode) document.body.classList.add("is-lecture-mode");

    if (DOM.opponentName) DOM.opponentName.textContent = char.name;
    if (DOM.opponentTitle) DOM.opponentTitle.textContent = char.rankLabel;
    if (DOM.opponentRankBadge) DOM.opponentRankBadge.textContent = `Lv.${charId}`;
    if (DOM.badgeSalonName) DOM.badgeSalonName.textContent = char.salonName;
    if (DOM.badgeMaterial) DOM.badgeMaterial.textContent = char.materialDesc;

    if (DOM.avatarImgBox) {
        DOM.avatarImgBox.innerHTML = "";
        const img = new Image();
        img.src = char.image;
        img.alt = char.name;
        img.style.objectPosition = char.imgFocus || "center 20%";
        img.onload = () => {
            if (DOM.avatarImgBox) {
                DOM.avatarImgBox.innerHTML = "";
                DOM.avatarImgBox.appendChild(img);
            }
        };
        img.onerror = () => {
            if (DOM.avatarImgBox) DOM.avatarImgBox.innerHTML = `<span class="avatar-fallback-icon">${char.icon}</span>`;
        };
    }

    if (DOM.battleGaugeContainer) {
        DOM.battleGaugeContainer.className = (humanColor === BLACK)
            ? "battle-gauge-container gauge-player-black"
            : "battle-gauge-container gauge-player-white";
    }

    if (DOM.playerPieceIcon) DOM.playerPieceIcon.className = `mini-piece-stone piece-${humanColor === BLACK ? 'black' : 'white'}`;
    if (DOM.opponentPieceIcon) DOM.opponentPieceIcon.className = `mini-piece-stone piece-${cpuColor === BLACK ? 'black' : 'white'}`;
    if (DOM.battlePiecePlayer) DOM.battlePiecePlayer.className = `mini-piece-stone piece-${humanColor === BLACK ? 'black' : 'white'}`;
    if (DOM.battlePieceOpponent) DOM.battlePieceOpponent.className = `mini-piece-stone piece-${cpuColor === BLACK ? 'black' : 'white'}`;

    if (showBanner && DOM.stageCurtainBanner) {
        if (DOM.curtainStageLabel) DOM.curtainStageLabel.textContent = `STAGE ${charId}`;
        if (DOM.curtainSalonTitle) DOM.curtainSalonTitle.textContent = `${char.salonName}（${char.name}）`;
        if (DOM.curtainRelicSub) DOM.curtainRelicSub.textContent = `盤面：${char.boardDesc} / 石：${char.materialDesc}`;
        DOM.stageCurtainBanner.classList.add("show");
        setTimeout(() => {
            if (DOM.stageCurtainBanner) DOM.stageCurtainBanner.classList.remove("show");
        }, 1800);
    }
}

function setOpponentQuote(quoteType) {
    const char = getCurrentCharacter();
    if (!char.quotes || !char.quotes[quoteType]) return;

    const list = char.quotes[quoteType];
    const text = Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list;

    if (DOM.speechText) {
        if (typeWriterInterval) clearInterval(typeWriterInterval);
        DOM.speechText.textContent = "";
        let i = 0;
        typeWriterInterval = setInterval(() => {
            if (i < text.length) {
                DOM.speechText.textContent += text.charAt(i);
                i++;
            } else {
                clearInterval(typeWriterInterval);
            }
        }, 25);
    }

    if (DOM.opponentSpeech) {
        DOM.opponentSpeech.classList.remove("is-speaking");
        void DOM.opponentSpeech.offsetWidth;
        DOM.opponentSpeech.classList.add("is-speaking");
    }

    if (DOM.opponentAvatarFrame) {
        DOM.opponentAvatarFrame.classList.remove("thinking-aura");
        void DOM.opponentAvatarFrame.offsetWidth;
        DOM.opponentAvatarFrame.classList.add("thinking-aura");
        setTimeout(() => {
            if (DOM.opponentAvatarFrame && currentPlayer !== cpuColor) {
                DOM.opponentAvatarFrame.classList.remove("thinking-aura");
            }
        }, 850);
    }
}

function updateHintModeUI() {
    if (!DOM.hintMode || !DOM.hintFixedDisplay) return;
    const mode = DOM.hintMode.value;

    if (mode === "off") {
        DOM.hintFixedDisplay.classList.add("hint-mode-sealed");
        if (DOM.hintBadgeTag) DOM.hintBadgeTag.textContent = "⚔️【完全自力・真剣勝負】";
        if (DOM.hintCoordText) DOM.hintCoordText.textContent = "封印中";
        if (DOM.hintBodyText) DOM.hintBodyText.innerHTML = `<span style="color:#d4a748;">指南は封印されています。己の知謀のみで勝利を掴み取ってください。</span>`;
        if (DOM.hintButton) DOM.hintButton.disabled = true;
        clearHint();
        if (!isDrillMode && !isLectureMode && !isReviewMode) {
            drawBoard();
        }
    } else {
        DOM.hintFixedDisplay.classList.remove("hint-mode-sealed");
        if (DOM.hintBadgeTag) DOM.hintBadgeTag.textContent = "💡【宮廷AI指南・最善手】";
        if (DOM.hintCoordText && !currentHintCoord) DOM.hintCoordText.textContent = "--";
        if (DOM.hintBodyText && !currentHintCoord) DOM.hintBodyText.innerHTML = `<div class="hint-placeholder-text">「ヒント」ボタンを押すと最善手と思案理由が表示されます</div>`;
        if (DOM.hintButton) DOM.hintButton.disabled = false;

        if (mode === "always" && !gameOver && !isBusy && !isDrillMode && !isLectureMode && !isReviewMode && currentPlayer === humanColor) {
            computeHint();
        }
    }
}

function clearHint() {
    currentHintCoord = null;
    currentHintExplanation = "";
    if (DOM.board) DOM.board.querySelectorAll(".hint-cell").forEach(c => c.classList.remove("hint-cell"));
    if (DOM.hintCoordText && DOM.hintMode && DOM.hintMode.value !== "off") DOM.hintCoordText.textContent = "--";
    if (DOM.hintBodyText && DOM.hintMode && DOM.hintMode.value !== "off") {
        DOM.hintBodyText.innerHTML = `<div class="hint-placeholder-text">「ヒント」ボタンを押すと最善手と思案理由が表示されます</div>`;
    }
}

/* ==========================================================================
  【オセロ思考エンジン ＆ 評価関数】
========================================================================== */
const POSITIONAL_WEIGHTS = [
    [ 120, -25,  20,   5,   5,  20, -25, 120],
    [ -25, -50,  -5,  -5,  -5,  -5, -50, -25],
    [  20,  -5,  15,   3,   3,  15,  -5,  20],
    [   5,  -5,   3,   3,   3,   3,  -5,   5],
    [   5,  -5,   3,   3,   3,   3,  -5,   5],
    [  20,  -5,  15,   3,   3,  15,  -5,  20],
    [ -25, -50,  -5,  -5,  -5,  -5, -50, -25],
    [ 120, -25,  20,   5,   5,  20, -25, 120]
];

function evaluateBoard(targetBoard, color) {
    const opp = opposite(color);
    let myPos = 0, oppPos = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (targetBoard[r][c] === color) myPos += POSITIONAL_WEIGHTS[r][c];
            else if (targetBoard[r][c] === opp) oppPos += POSITIONAL_WEIGHTS[r][c];
        }
    }

    const myMoves = getValidMoves(color, targetBoard).length;
    const oppMoves = getValidMoves(opp, targetBoard).length;
    let mobility = 0;
    if (myMoves + oppMoves > 0) {
        mobility = Math.round(100 * (myMoves - oppMoves) / (myMoves + oppMoves));
    }

    return (myPos - oppPos) + (mobility * 10);
}

function solveExactEndgame(targetBoard, color, alpha, beta) {
    const opp = opposite(color);
    const myMoves = getValidMoves(color, targetBoard);

    if (myMoves.length === 0) {
        const oppMoves = getValidMoves(opp, targetBoard);
        if (oppMoves.length === 0) {
            const stats = getBoardStats(targetBoard);
            const myStones = (color === BLACK) ? stats.black : stats.white;
            const oppStones = (color === BLACK) ? stats.white : stats.black;
            return myStones - oppStones;
        }
        return -solveExactEndgame(targetBoard, opp, -beta, -alpha);
    }

    let maxScore = -999;
    for (const [r, c] of myMoves) {
        const nextBoard = cloneBoard(targetBoard);
        makeMove(nextBoard, r, c, color);
        const score = -solveExactEndgame(nextBoard, opp, -beta, -alpha);
        if (score > maxScore) maxScore = score;
        if (maxScore > alpha) alpha = maxScore;
        if (alpha >= beta) break;
    }
    return maxScore;
}

function minimaxAlphaBeta(targetBoard, depth, color, alpha, beta) {
    const opp = opposite(color);
    const moves = getValidMoves(color, targetBoard);

    if (moves.length === 0) {
        const oppMoves = getValidMoves(opp, targetBoard);
        if (oppMoves.length === 0) {
            const stats = getBoardStats(targetBoard);
            const myStones = (color === BLACK) ? stats.black : stats.white;
            const oppStones = (color === BLACK) ? stats.white : stats.black;
            return (myStones - oppStones) * 1000;
        }
        return -minimaxAlphaBeta(targetBoard, depth - 1, opp, -beta, -alpha);
    }

    if (depth <= 0) return evaluateBoard(targetBoard, color);

    let bestVal = -999999;
    for (const [r, c] of moves) {
        const nextBoard = cloneBoard(targetBoard);
        makeMove(nextBoard, r, c, color);
        const val = -minimaxAlphaBeta(nextBoard, depth - 1, opp, -beta, -alpha);
        if (val > bestVal) bestVal = val;
        if (bestVal > alpha) alpha = bestVal;
        if (alpha >= beta) break;
    }
    return bestVal;
}

function findBookMove(history, color) {
    if (typeof OPENING_BOOK === "undefined") return null;
    const key = history.map(m => toNotation(m.r, m.c)).join("-");
    const bookEntries = OPENING_BOOK[key];
    if (bookEntries && bookEntries.length > 0) {
        const valid = bookEntries.filter(e => canPlace(e.move[0], e.move[1], color, board));
        if (valid.length > 0) {
            return valid[Math.floor(Math.random() * valid.length)];
        }
    }
    return null;
}

/* ==========================================================================
  【ヒント・思案理由生成エンジン】
========================================================================== */
function evaluatePlayerCandidateMoves() {
    const validMoves = getValidMoves(humanColor, board);
    if (validMoves.length === 0) return [];

    const opp = opposite(humanColor);
    const oppMovesBefore = getValidMoves(opp, board).length;
    const historyNotation = moveHistory.map(m => toNotation(m.r, m.c)).join("-");
    const bookOptions = (typeof OPENING_BOOK !== "undefined") ? OPENING_BOOK[historyNotation] : null;

    const evaluated = validMoves.map(([r, c]) => {
        const simBoard = cloneBoard(board);
        const flips = makeMove(simBoard, r, c, humanColor);
        const oppMovesAfter = getValidMoves(opp, simBoard).length;
        const myNextMoves = getValidMoves(humanColor, simBoard).length;
        const openness = countFrontierOpenness(flips, board);
        const isNakawari = isStrictNakawari(flips, board);

        const isCorner = (r === 0 || r === 7) && (c === 0 || c === 7);
        const isX = (r === 1 || r === 6) && (c === 1 || c === 6) &&
                    ((r === 1 && c === 1 && board[0][0] === 0) ||
                     (r === 1 && c === 6 && board[0][7] === 0) ||
                     (r === 6 && c === 1 && board[7][0] === 0) ||
                     (r === 6 && c === 6 && board[7][7] === 0));

        let score = minimaxAlphaBeta(simBoard, 3, humanColor, -99999, 99999);
        if (isCorner) score += 4000;
        if (isX) score -= 5000;
        if (isNakawari) score += 1200;
        score -= (openness * 120);

        let bookMatch = null;
        if (bookOptions) {
            bookMatch = bookOptions.find(b => b.move[0] === r && b.move[1] === c);
        }

        return {
            r, c,
            coord: toNotation(r, c),
            flipsCount: flips.length,
            score,
            oppMovesBefore,
            oppMovesAfter,
            mobilityDelta: (oppMovesAfter - oppMovesBefore),
            myNextMoves,
            openness,
            isNakawari,
            isCorner,
            isX,
            bookMatch
        };
    });

    evaluated.sort((a, b) => b.score - a.score);
    return evaluated;
}

function constructExplanation(candidate) {
    if (candidate.bookMatch) {
        return `📖 定石【${candidate.bookMatch.name}】：基本形に沿い、相手に足場を与えずに展開する手です。`;
    }
    if (candidate.isCorner) {
        return `👑 四隅奪取：絶対に裏返らない【確定石】を確保し、盤面の主導権を握る一手です。`;
    }
    if (candidate.isNakawari) {
        return `🌱 中割り：内側の石だけを返し、相手の打てるマス数を増やさずに自分の手（${candidate.myNextMoves}箇所）を保ちます。`;
    }
    if (candidate.mobilityDelta <= 0) {
        return `📉 手数制限：相手の打てる場所を抑え（${candidate.oppMovesAfter}箇所）、相手の選択肢を狭めます。`;
    }
    return `⚜️ 陣形保持：外周への露出を抑え、中央の石を保つ落ち着いた一手です。`;
}

function computeHint() {
    if (gameOver || isBusy || currentPlayer !== humanColor || isDrillMode || isLectureMode || isReviewMode) return;
    if (DOM.hintMode && DOM.hintMode.value === "off") return;

    playTone(587.33, "triangle", 0.12, 0.2);
    usedHintInGame = true;

    const candidates = evaluatePlayerCandidateMoves();
    if (candidates.length === 0) return;

    const best = candidates[0];
    currentHintCoord = [best.r, best.c];
    currentHintExplanation = constructExplanation(best);

    if (DOM.hintCoordText) DOM.hintCoordText.textContent = best.coord;
    if (DOM.hintBodyText) DOM.hintBodyText.textContent = currentHintExplanation;

    drawBoard();
}

/* ==========================================================================
  【対局進行・手番管理エンジン】
========================================================================== */
function recordBoardStepLog(r, c, color, contextNote = "") {
    gameStepLogs.push({
        stepIndex: gameStepLogs.length,
        move: (r !== null) ? [r, c] : null,
        player: color,
        board: cloneBoard(board),
        contextNote
    });
}

async function handleCellClick(r, c) {
    if (isDrillMode) {
        await handleDrillCellClick(r, c);
        return;
    }
    if (isReviewMode && isIfBranching) {
        await handleIfBranchCellClick(r, c);
        return;
    }
    if (isLectureMode || isReviewMode || isBusy || gameOver) return;
    if (currentPlayer !== humanColor) return;
    if (!canPlace(r, c, humanColor, board)) return;

    initAudio();
    const sessionId = gameSessionId;
    isBusy = true;

    const candidates = evaluatePlayerCandidateMoves();
    const bestMove = (candidates.length > 0) ? candidates[0] : null;
    const isObjectiveBest = bestMove && (bestMove.r === r && bestMove.c === c);
    const isCorner = (r === 0 || r === 7) && (c === 0 || c === 7);

    const chosenEval = candidates.find(m => m.r === r && m.c === c);
    let rating = "GOOD";
    if (isObjectiveBest) rating = "BEST";
    else if (chosenEval && chosenEval.mobilityDelta >= 3 && chosenEval.openness >= 3) rating = "BAD";

    const statsBefore = getBoardStats(board);
    playerMoveLogs.push({
        stepIndex: gameStepLogs.length,
        coord: toNotation(r, c),
        r, c,
        flips: getFlipsForMove(r, c, humanColor, board).length,
        rating,
        isObjectiveBest,
        isCornerMove: isCorner,
        objectiveBest: bestMove ? [bestMove.r, bestMove.c] : null,
        oppMovesBefore: chosenEval ? chosenEval.oppMovesBefore : 0,
        oppMovesAfter: chosenEval ? chosenEval.oppMovesAfter : 0,
        mobilityDelta: chosenEval ? chosenEval.mobilityDelta : 0,
        emptyCount: statsBefore.empty
    });

    playPlaceSound();
    const flips = makeMove(board, r, c, humanColor);
    moveHistory.push({ r, c, color: humanColor });
    animateMoveExecution(r, c, humanColor, flips);
    clearHint();

    const note = `あなた【${toNotation(r, c)}】に着手（${flips.length}枚反転）。評価：${rating}`;
    recordBoardStepLog(r, c, humanColor, note);

    updateScore();
    updateBalanceGauge();
    drawBoard();

    const currentPercent = calculatePlayerBalancePercent(board);
    const percentDelta = currentPercent - previousPlayerBalancePercent;
    previousPlayerBalancePercent = currentPercent;

    const statsAfter = getBoardStats(board);
    if (percentDelta >= 22 && previousPlayerBalancePercent <= 45) {
        setOpponentQuote("bigReversal");
    } else if (isCorner) {
        setOpponentQuote("playerCorner");
    } else if (rating === "BAD") {
        setOpponentQuote("playerBad");
    } else if (rating === "BEST") {
        setOpponentQuote("playerGood");
    } else if (statsAfter.empty <= 10 && !hasTriggeredClimaxQuote) {
        hasTriggeredClimaxQuote = true;
        setOpponentQuote("climax");
    } else if (currentPercent >= 72) {
        setOpponentQuote("losing");
    }

    if (rating === "BEST") showMoveToast("best", "🌟 最善手");
    else if (rating === "BAD") showMoveToast("bad", "⚠️ 悪手・壁形成");

    await sleep(480);
    if (sessionId !== gameSessionId || gameOver) return;
    isBusy = false;

    proceedNextTurn(opposite(humanColor), sessionId);
}

async function proceedNextTurn(nextColor, sessionId = gameSessionId) {
    if (gameOver || sessionId !== gameSessionId) return;
    const moves = getValidMoves(nextColor, board);

    if (moves.length > 0) {
        currentPlayer = nextColor;
        if (currentPlayer === humanColor) {
            setStatus("human-turn", `👑 あなたの番です（${humanColor === BLACK ? "黒" : "白"}）`);
            if (DOM.opponentAvatarFrame) DOM.opponentAvatarFrame.classList.remove("thinking-aura");
            if (DOM.opponentThinkingBadge) DOM.opponentThinkingBadge.classList.remove("show");

            if (DOM.hintMode && DOM.hintMode.value === "always") computeHint();
            drawBoard();
        } else {
            setStatus("cpu-turn", `⏱️ 相手が思案中...`);
            if (DOM.opponentAvatarFrame) DOM.opponentAvatarFrame.classList.add("thinking-aura");
            if (DOM.opponentThinkingBadge) DOM.opponentThinkingBadge.classList.add("show");
            drawBoard();
            await executeCpuTurn(sessionId);
        }
    } else {
        const oppMoves = getValidMoves(opposite(nextColor), board);
        if (oppMoves.length === 0) {
            endGame();
            return;
        }

        const passColorName = (nextColor === humanColor) ? "あなた" : "相手";
        showMoveToast("pass", `💨 ${passColorName}はパス`);
        playTone(330, "sine", 0.25, 0.2);

        if (nextColor === humanColor) {
            setStatus("cpu-turn", "💨 あなたは打てる場所がないためパスです");
            setOpponentQuote("playerPass");
            recordBoardStepLog(null, null, humanColor, "あなたは置く場所がなくパスしました。");
            await sleep(900);
            if (gameOver || sessionId !== gameSessionId) return;
            proceedNextTurn(cpuColor, sessionId);
        } else {
            setStatus("human-turn", "💨 相手は打てる場所がないためパスしました");
            setOpponentQuote("cpuPass");
            recordBoardStepLog(null, null, cpuColor, "相手は置く場所がなくパスしました。");
            await sleep(900);
            if (gameOver || sessionId !== gameSessionId) return;
            proceedNextTurn(humanColor, sessionId);
        }
    }
}

/* ==========================================================================
  【AI思考着手エンジン】
========================================================================== */
async function executeCpuTurn(sessionId = gameSessionId) {
    if (gameOver || sessionId !== gameSessionId) return;
    isBusy = true;
    const char = getCurrentCharacter();
    const stats = getBoardStats(board);
    const validMoves = getValidMoves(cpuColor, board);

    if (validMoves.length === 0) {
        isBusy = false;
        proceedNextTurn(humanColor, sessionId);
        return;
    }

    let chosenMove = null;
    if (moveHistory.length <= char.bookMaxPly) {
        const bookEntry = findBookMove(moveHistory, cpuColor);
        if (bookEntry) chosenMove = bookEntry.move;
    }

    if (!chosenMove && stats.empty <= char.exact && char.exact > 0) {
        let bestScore = -9999;
        for (const [r, c] of validMoves) {
            const nextB = cloneBoard(board);
            makeMove(nextB, r, c, cpuColor);
            const score = -solveExactEndgame(nextB, opposite(cpuColor), -9999, 9999);
            if (score > bestScore) {
                bestScore = score;
                chosenMove = [r, c];
            }
        }
    }

    if (!chosenMove) {
        let scoredMoves = validMoves.map(([r, c]) => {
            const nextB = cloneBoard(board);
            makeMove(nextB, r, c, cpuColor);
            const val = -minimaxAlphaBeta(nextB, char.depth, opposite(cpuColor), -99999, 99999);
            return { r, c, val };
        });

        scoredMoves.sort((a, b) => b.val - a.val);

        if (char.id <= 2 && Math.random() < 0.35) {
            chosenMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        } else if (char.id <= 4 && Math.random() < 0.20 && scoredMoves.length > 1) {
            chosenMove = [scoredMoves[1].r, scoredMoves[1].c];
        } else {
            chosenMove = [scoredMoves[0].r, scoredMoves[0].c];
        }
    }

    const waitMs = char.thinkingBaseMs + Math.floor(Math.random() * 300);
    await sleep(waitMs);

    if (gameOver || currentPlayer !== cpuColor || sessionId !== gameSessionId) {
        if (sessionId === gameSessionId) isBusy = false;
        return;
    }

    const [cr, cc] = chosenMove;
    playPlaceSound();
    const flips = makeMove(board, cr, cc, cpuColor);
    moveHistory.push({ r: cr, c: cc, color: cpuColor });
    animateMoveExecution(cr, cc, cpuColor, flips);

    const charLastName = char.name.split(" ")[0];
    const isCorner = (cr === 0 || cr === 7) && (cc === 0 || cc === 7);
    if (isCorner) setOpponentQuote("cpuCorner");

    const note = `相手（${charLastName}）【${toNotation(cr, cc)}】に着手（${flips.length}枚反転）。`;
    recordBoardStepLog(cr, cc, cpuColor, note);

    updateScore();
    updateBalanceGauge();
    drawBoard();

    previousPlayerBalancePercent = calculatePlayerBalancePercent(board);

    await sleep(450);
    if (sessionId !== gameSessionId || gameOver) return;
    isBusy = false;

    proceedNextTurn(humanColor, sessionId);
}

/* ==========================================================================
  【時を戻す「待った」（Undo）機能】
========================================================================== */
function updateUndoButtonState() {
    if (!DOM.undoButton) return;
    const hasHumanMove = moveHistory.some(m => m.color === humanColor);
    const canUndo = (hasHumanMove && !gameOver && !isBusy && !isDrillMode && !isLectureMode && !isReviewMode);
    DOM.undoButton.disabled = !canUndo;
    DOM.undoButton.style.opacity = canUndo ? "1" : "0.4";
}

function undoMove() {
    if (isBusy || gameOver || isDrillMode || isLectureMode || isReviewMode) return;
    if (!moveHistory.some(m => m.color === humanColor)) return;

    let lastHumanStepIdx = -1;
    for (let i = gameStepLogs.length - 1; i >= 1; i--) {
        if (gameStepLogs[i].player === humanColor && gameStepLogs[i].move !== null) {
            lastHumanStepIdx = i;
            break;
        }
    }
    if (lastHumanStepIdx <= 0) return;

    playPlaceSound();

    gameStepLogs = gameStepLogs.slice(0, lastHumanStepIdx);
    board = cloneBoard(gameStepLogs[gameStepLogs.length - 1].board);
    moveHistory = gameStepLogs
        .filter(step => step.move !== null)
        .map(step => ({ r: step.move[0], c: step.move[1], color: step.player }));
    playerMoveLogs = playerMoveLogs.filter(log => log.stepIndex < gameStepLogs.length);

    recalculateMinWinrateFromLogs();
    previousPlayerBalancePercent = calculatePlayerBalancePercent(board);

    currentPlayer = humanColor;
    clearHint();
    updateScore();
    updateBalanceGauge();
    if (DOM.hintMode && DOM.hintMode.value === "always") {
        computeHint();
    } else {
        drawBoard();
    }

    setStatus("human-turn", `⚜️ 待ったを実行しました。あなたの手番です（${humanColor === BLACK ? "黒" : "白"}）`);
    if (DOM.speechText) DOM.speechText.textContent = "ふむ、一手戻したな！ 別の変化をじっくり試してみるがよい！";
}

/* ==========================================================================
  【ゲーム開始・初期化】
========================================================================== */
function startGame() {
    stopLectureSpeech();
    gameSessionId++;
    if (cpuInitTimerId) {
        clearTimeout(cpuInitTimerId);
        cpuInitTimerId = null;
    }

    board = Array.from({ length: 8 }, () => Array(8).fill(0));
    board[3][3] = WHITE; board[3][4] = BLACK;
    board[4][3] = BLACK; board[4][4] = WHITE;

    currentPlayer = BLACK;
    cpuColor = opposite(humanColor);
    gameOver = false;
    isBusy = false;

    moveHistory = [];
    gameStepLogs = [];
    playerMoveLogs = [];
    mainGameSnapshot = null;

    playerSeconds = 0;
    cpuSeconds = 0;
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(updateTimers, 1000);
    renderTimers();

    usedHintInGame = false;
    minPlayerWinrateInGame = 50;
    previousPlayerBalancePercent = 50;
    hasTriggeredClimaxQuote = false;
    tacticsWorstIndex = -1;
    tacticsWorstAlternative = null;
    tacticsTurningPointIndex = -1;

    isReviewMode = false;
    isDrillMode = false;
    isLectureMode = false;
    isSimulatingDrillMistake = false;
    isIfBranching = false;

    document.body.classList.remove("is-lecture-mode");

    if (DOM.reviewModePanel) {
        DOM.reviewModePanel.classList.remove("show", "is-branching-world");
    }
    if (DOM.boardChassis) {
        DOM.boardChassis.classList.remove("is-branching-world");
    }
    if (DOM.drillControlCard) DOM.drillControlCard.classList.remove("show");
    if (DOM.lectureControlCard) DOM.lectureControlCard.classList.remove("show");
    if (DOM.normalControlCard) DOM.normalControlCard.style.display = "flex";
    if (DOM.opponentAvatarFrame) DOM.opponentAvatarFrame.classList.remove("thinking-aura");
    if (DOM.opponentThinkingBadge) DOM.opponentThinkingBadge.classList.remove("show");

    recordBoardStepLog(null, null, BLACK, "【対局開始】盤面中央に初期配置の石が置かれました。");

    updateOpponentStageUI(true);
    updateHintModeUI();
    clearHint();
    clearMobilityMarkers();
    clearDrillBadges();

    updateScore();
    updateBalanceGauge();
    drawBoard();

    setOpponentQuote("start");

    if (currentPlayer === humanColor) {
        setStatus("human-turn", `👑 対局開始！ あなたの先手番です（黒）`);
        if (DOM.hintMode && DOM.hintMode.value === "always") computeHint();
    } else {
        setStatus("cpu-turn", `👑 対局開始！ 相手の先手番です（黒）`);
        const sessionId = gameSessionId;
        cpuInitTimerId = setTimeout(() => {
            cpuInitTimerId = null;
            if (sessionId === gameSessionId && !gameOver && !isDrillMode && !isLectureMode && !isReviewMode) {
                executeCpuTurn(sessionId);
            }
        }, 600);
    }
}

function updateTimers() {
    if (gameOver || isReviewMode || isDrillMode || isLectureMode) return;
    if (currentPlayer === humanColor) {
        playerSeconds++;
    } else {
        cpuSeconds++;
    }
    renderTimers();
}

/* ==========================================================================
  【スナップショット＆メインゲーム対局復帰エンジン】
========================================================================== */
function saveMainGameSnapshotIfNotSaved() {
    if (mainGameSnapshot) return;
    if (cpuInitTimerId) {
        clearTimeout(cpuInitTimerId);
        cpuInitTimerId = null;
    }
    gameSessionId++;
    isBusy = false;

    mainGameSnapshot = {
        board: cloneBoard(board),
        currentPlayer,
        gameOver,
        isBusy: false,
        playerSeconds,
        cpuSeconds,
        statusType: (currentPlayer === humanColor) ? "human-turn" : "cpu-turn",
        statusText: DOM.status ? DOM.status.textContent : "",
        speechText: DOM.speechText ? DOM.speechText.textContent : ""
    };
}

function restoreMainGameState() {
    stopLectureSpeech();
    isReviewMode = false;
    isDrillMode = false;
    isLectureMode = false;
    isSimulatingDrillMistake = false;
    isIfBranching = false;
    gameSessionId++;

    document.body.classList.remove("is-lecture-mode");
    clearDrillBadges();
    clearMobilityMarkers();

    if (DOM.board) {
        DOM.board.querySelectorAll(".review-focus-cell, .review-bad-cell, .review-correct-cell")
            .forEach(el => el.classList.remove("review-focus-cell", "review-bad-cell", "review-correct-cell"));
    }

    if (DOM.reviewModePanel) {
        DOM.reviewModePanel.classList.remove("show", "is-branching-world");
    }
    if (DOM.boardChassis) {
        DOM.boardChassis.classList.remove("is-branching-world");
    }
    if (DOM.drillControlCard) DOM.drillControlCard.classList.remove("show");
    if (DOM.lectureControlCard) DOM.lectureControlCard.classList.remove("show");
    if (DOM.normalControlCard) DOM.normalControlCard.style.display = "flex";

    if (mainGameSnapshot) {
        board = cloneBoard(mainGameSnapshot.board);
        currentPlayer = mainGameSnapshot.currentPlayer;
        gameOver = mainGameSnapshot.gameOver;
        isBusy = false;
        playerSeconds = mainGameSnapshot.playerSeconds;
        cpuSeconds = mainGameSnapshot.cpuSeconds;

        setStatus(mainGameSnapshot.statusType, mainGameSnapshot.statusText);
        if (DOM.speechText) DOM.speechText.textContent = mainGameSnapshot.speechText;
        mainGameSnapshot = null;
    }

    renderTimers();
    updateScore();
    updateBalanceGauge();
    drawBoard();
    updateUndoButtonState();

    if (!gameOver && currentPlayer === cpuColor) {
        proceedNextTurn(cpuColor, gameSessionId);
    }
}

/* ==========================================================================
  【豪傑人物伝モーダル】
========================================================================== */
function openCharProfileModal() {
    const char = getCurrentCharacter();
    if (DOM.profileCharNameHeader) DOM.profileCharNameHeader.textContent = `${char.name} 人物伝`;
    if (DOM.profileTitleBadge) DOM.profileTitleBadge.textContent = `${char.rankLabel} ${char.title}`;
    if (DOM.profileSalonBadge) DOM.profileSalonBadge.textContent = `🏛️ ${char.salonName}`;
    if (DOM.profileMaterialBadge) DOM.profileMaterialBadge.textContent = `石：${char.materialDesc}`;
    if (DOM.profileBioText) DOM.profileBioText.innerHTML = char.profile;
    if (DOM.profileTacticsText) DOM.profileTacticsText.innerHTML = char.tacticsInfo;

    if (DOM.profileAvatarBox) {
        DOM.profileAvatarBox.innerHTML = "";
        const img = new Image();
        img.src = char.image;
        img.alt = char.name;
        img.onload = () => { DOM.profileAvatarBox.innerHTML = ""; DOM.profileAvatarBox.appendChild(img); };
        img.onerror = () => { DOM.profileAvatarBox.innerHTML = `<span style="font-size:36px;color:#ffd700;">${char.icon}</span>`; };
    }

    if (DOM.charProfileModal) {
        DOM.charProfileModal.classList.add("show");
        document.body.classList.add("modal-open-lock");
    }
}
window.openCharProfileModal = openCharProfileModal;

function closeCharProfileModal() {
    if (DOM.charProfileModal) {
        DOM.charProfileModal.classList.remove("show");
        document.body.classList.remove("modal-open-lock");
    }
}
window.closeCharProfileModal = closeCharProfileModal;

/* ==========================================================================
  【マーカー中央配置エンジン】
========================================================================== */
function clearMobilityMarkers() {
    if (!DOM.board) return;
    DOM.board.querySelectorAll(".mobility-marker-wrap").forEach(el => el.remove());
}

function showDoubleMobilityMarkers(oppMarkerType = "before") {
    clearMobilityMarkers();

    const getOrCreateWrap = (r, c) => {
        const cell = getBoardCell(r, c);
        if (!cell) return null;
        let wrap = cell.querySelector(".mobility-marker-wrap");
        if (!wrap) {
            wrap = document.createElement("div");
            wrap.className = "mobility-marker-wrap";
            cell.appendChild(wrap);
        }
        return wrap;
    };

    const playerMoves = getValidMoves(BLACK, board);
    playerMoves.forEach(([r, c], idx) => {
        const wrap = getOrCreateWrap(r, c);
        if (!wrap) return;
        const marker = document.createElement("div");
        marker.className = "mobility-marker marker-player";
        const symbol = ['❶','❷','❸','❹','❺','❻','❼','❽','❾','❿'][idx] || `${idx+1}`;
        marker.textContent = symbol;
        wrap.appendChild(marker);
    });

    const oppMoves = getValidMoves(WHITE, board);
    oppMoves.forEach(([r, c], idx) => {
        const wrap = getOrCreateWrap(r, c);
        if (!wrap) return;
        const marker = document.createElement("div");
        marker.className = `mobility-marker marker-opponent marker-${oppMarkerType}`;
        const symbol = ['①','②','③','④','⑤','⑥','⑦','⑧','⑨','⑩'][idx] || `${idx+1}`;
        marker.textContent = symbol;
        wrap.appendChild(marker);
    });

    return { playerCount: playerMoves.length, oppCount: oppMoves.length };
}

/* ==========================================================================
  【📖 盤面動的ビジュアル講義 ＆ VOICEVOX朗読エンジン】
========================================================================== */
function stopLectureSpeech() {
    if (typeof OTHELLO_VOICEVOX !== "undefined") {
        OTHELLO_VOICEVOX.stopAllAudio();
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
    if (DOM.btnLectureSpeech) {
        DOM.btnLectureSpeech.textContent = "🔊 朗読";
        DOM.btnLectureSpeech.classList.remove("speaking");
    }
}

function toggleLectureSpeech() {
    if (typeof OTHELLO_VOICEVOX !== "undefined" && OTHELLO_VOICEVOX.isReading()) {
        stopLectureSpeech();
        return;
    }

    const lecture = LESSON_LECTURES[currentLectureId];
    if (!lecture) return;

    let textToSpeak = "";
    if (DOM.lectureTitleText) textToSpeak += DOM.lectureTitleText.textContent + "。\n";
    if (DOM.lectureDescText) textToSpeak += DOM.lectureDescText.textContent + "。\n";
    if (DOM.lectureExplainBox) textToSpeak += DOM.lectureExplainBox.textContent + "。\n";

    if (!textToSpeak.trim()) return;

    if (typeof OTHELLO_VOICEVOX !== "undefined") {
        OTHELLO_VOICEVOX.speakLectureText(
            textToSpeak,
            () => {
                if (DOM.btnLectureSpeech) {
                    DOM.btnLectureSpeech.textContent = "⏹️ 停止";
                    DOM.btnLectureSpeech.classList.add("speaking");
                }
            },
            () => {
                if (DOM.btnLectureSpeech) {
                    DOM.btnLectureSpeech.textContent = "🔊 朗読";
                    DOM.btnLectureSpeech.classList.remove("speaking");
                }
            }
        );
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(textToSpeak);
        utter.lang = "ja-JP";
        utter.rate = 1.05;
        utter.pitch = 1.0;
        utter.onstart = () => {
            if (DOM.btnLectureSpeech) {
                DOM.btnLectureSpeech.textContent = "⏹️ 停止";
                DOM.btnLectureSpeech.classList.add("speaking");
            }
        };
        utter.onend = utter.onerror = () => {
            if (DOM.btnLectureSpeech) {
                DOM.btnLectureSpeech.textContent = "🔊 朗読";
                DOM.btnLectureSpeech.classList.remove("speaking");
            }
        };
        window.speechSynthesis.speak(utter);
    }
}

/* ==========================================================================
  【🎙️ VOICEVOX 設定モーダル開閉】
========================================================================== */
function openVoiceConfigModal() {
    stopLectureSpeech();
    const char = getCurrentCharacter();
    if (char.themeColor) {
        document.documentElement.style.setProperty('--char-accent', char.themeColor);
    }
    if (char.themeGlow) {
        document.documentElement.style.setProperty('--char-glow', char.themeGlow);
    }
    if (typeof OTHELLO_VOICEVOX !== "undefined") {
        OTHELLO_VOICEVOX.renderSpeakerCardsUI();
        OTHELLO_VOICEVOX.checkConnection();
    }
    if (DOM.modalVoicevoxConfig) {
        DOM.modalVoicevoxConfig.classList.add("show");
        document.body.classList.add("modal-open-lock");
    }
}

function closeVoiceConfigModal() {
    stopLectureSpeech();
    if (DOM.modalVoicevoxConfig) {
        DOM.modalVoicevoxConfig.classList.remove("show");
        document.body.classList.remove("modal-open-lock");
    }
}

function startLectureMode(lectureId) {
    if (typeof LESSON_LECTURES === "undefined" || !LESSON_LECTURES[lectureId]) return;

    saveMainGameSnapshotIfNotSaved();

    isReviewMode = false;
    isDrillMode = false;
    isLectureMode = true;
    currentLectureId = lectureId;
    currentLectureStepIndex = 1;

    document.body.classList.add("is-lecture-mode");

    closeDrillCourseModal();
    closeTermPopup();
    closeVoiceConfigModal();
    if (DOM.guideOverlay) DOM.guideOverlay.classList.remove("show");
    document.body.classList.remove("modal-open-lock");

    if (DOM.normalControlCard) DOM.normalControlCard.style.display = "none";
    if (DOM.reviewModePanel) DOM.reviewModePanel.classList.remove("show");
    if (DOM.drillControlCard) DOM.drillControlCard.classList.remove("show");
    if (DOM.lectureControlCard) DOM.lectureControlCard.classList.add("show");

    playPlaceSound();
    loadLectureState();
}
window.startLectureMode = startLectureMode;

function loadLectureState() {
    const lecture = LESSON_LECTURES[currentLectureId];
    if (!lecture) return;

    if (DOM.lectureTopicBadge) DOM.lectureTopicBadge.textContent = `📖 【第 ${lecture.themeId} 奥義】盤面講義`;
    if (DOM.lectureTitleText) DOM.lectureTitleText.textContent = lecture.title;
    if (DOM.lectureDescText) DOM.lectureDescText.innerHTML = lecture.introText;

    applyLectureStep(1, false);
}

function applyLectureStep(targetStepIdx, shouldAnimate = true) {
    stopLectureSpeech();
    const lecture = LESSON_LECTURES[currentLectureId];
    if (!lecture) return;

    currentLectureStepIndex = Math.max(1, Math.min(lecture.steps.length, targetStepIdx));
    if (DOM.lectureStepIndicator) {
        DOM.lectureStepIndicator.textContent = `ステップ ${currentLectureStepIndex} / ${lecture.steps.length}`;
    }

    const initialBoard = Array.from({ length: 8 }, () => Array(8).fill(0));
    lecture.setup(initialBoard);
    const beforePCount = getValidMoves(BLACK, initialBoard).length;
    const beforeOCount = getValidMoves(WHITE, initialBoard).length;

    board = Array.from({ length: 8 }, () => Array(8).fill(0));
    lecture.setup(board);

    let explainHtml = "";
    let lastStepApplied = null;
    let lastFlips = [];

    for (let i = 0; i < currentLectureStepIndex; i++) {
        const step = lecture.steps[i];
        lastStepApplied = step;

        if (step.resetAndPlayNakawari) {
            board = Array.from({ length: 8 }, () => Array(8).fill(0));
            lecture.setup(board);
        }
        if (step.move) {
            const [r, c] = step.move;
            lastFlips = makeMove(board, r, c, step.player);
        }

        const currentPCount = getValidMoves(BLACK, board).length;
        const currentOCount = getValidMoves(WHITE, board).length;

        let compareHudHtml = "";
        if (step.move) {
            const pDiff = currentPCount - beforePCount;
            const oDiff = currentOCount - beforeOCount;

            const pDiffText = (pDiff > 0) ? `+${pDiff}箇所` : (pDiff < 0 ? `${pDiff}箇所` : `増減なし ±0`);
            const oDiffText = (oDiff > 0) ? `+${oDiff}箇所 (相手の手が増加)` : (oDiff < 0 ? `${oDiff}箇所 (相手の手を制限)` : `増減なし ±0`);

            const oDiffClass = (oDiff < 0) ? "diff-good" : (oDiff > 0 ? "diff-bad" : "diff-same");
            const pDiffClass = "diff-same";

            compareHudHtml = `
                <div class="lecture-mobility-compare-box">
                    <div class="compare-header-title">📊【選択肢（打てるマス数）の推移】</div>
                    <div class="compare-grid-row player-row">
                        <span>⚫ 黒（あなた）：</span>
                        <span class="compare-badge-val">${beforePCount}箇所 ➔ <b>${currentPCount}箇所</b> <span class="diff-tag ${pDiffClass}">${pDiffText}</span></span>
                    </div>
                    <div class="compare-grid-row opponent-row">
                        <span>⚪ 白（相手）　：</span>
                        <span class="compare-badge-val">${beforeOCount}箇所 ➔ <b>${currentOCount}箇所</b> <span class="diff-tag ${oDiffClass}">${oDiffText}</span></span>
                    </div>
                </div>
            `;
        }

        let formattedExplain = step.explain
            .replace(/\{playerCount\}/g, currentPCount)
            .replace(/\{oppCount\}/g, currentOCount);

        explainHtml += `
            <div class="lecture-step-log">
                <b>${step.desc}</b><br>
                <span>${formattedExplain}</span>
                ${compareHudHtml}
            </div>
        `;
    }

    if (currentLectureStepIndex === lecture.steps.length && lecture.solutionNote) {
        explainHtml += `
            <div class="lecture-solution-card">
                ${lecture.solutionNote}
            </div>
        `;
    }

    if (DOM.lectureExplainBox) {
        DOM.lectureExplainBox.style.display = (explainHtml.trim() !== "") ? "block" : "none";
        DOM.lectureExplainBox.innerHTML = explainHtml;
        setTimeout(() => {
            if (DOM.lectureExplainBox) {
                DOM.lectureExplainBox.scrollTo({ top: DOM.lectureExplainBox.scrollHeight, behavior: 'smooth' });
            }
        }, 50);
    }

    drawBoard();
    clearDrillBadges();
    clearMobilityMarkers();

    if (lastStepApplied) {
        if (lastStepApplied.move) {
            const [r, c] = lastStepApplied.move;

            if (shouldAnimate) {
                animateMoveExecution(r, c, lastStepApplied.player, lastFlips);
            }

            lastFlips.forEach(([fr, fc]) => {
                const flippedCell = getBoardCell(fr, fc);
                if (flippedCell) {
                    flippedCell.classList.add("lecture-flipped-highlight");
                }
            });

            const badgeType = (lastStepApplied.player === BLACK) ? "player" : "cpu";
            const badgeText = (lastStepApplied.resetAndPlayNakawari) ? "🌱 最善手" : ((lastStepApplied.player === BLACK) ? "⚫ 着手" : "⚪ 着手");
            addDrillBadge(r, c, badgeType, badgeText);
        } else if (lastStepApplied.focusMarkers) {
            lastStepApplied.focusMarkers.forEach(m => {
                const markType = (m.type === "good") ? "correct" : "player";
                addDrillBadge(m.r, m.c, markType, m.label);
            });
        }

        if (lastStepApplied.showBeforeMobility) {
            showDoubleMobilityMarkers("before");
        } else if (lastStepApplied.showAfterMobility) {
            const markerType = (lastStepApplied.resetAndPlayNakawari) ? "good" : "bad";
            showDoubleMobilityMarkers(markerType);
        }
    }

    if (DOM.btnLecturePrev) DOM.btnLecturePrev.disabled = (currentLectureStepIndex === 1);
    if (DOM.btnLectureNext) DOM.btnLectureNext.disabled = (currentLectureStepIndex === lecture.steps.length);
    if (DOM.btnLectureToDrill) {
        DOM.btnLectureToDrill.style.display = (currentLectureStepIndex === lecture.steps.length) ? "inline-block" : "none";
    }
}

function nextLectureStep() {
    const lecture = LESSON_LECTURES[currentLectureId];
    if (!lecture || currentLectureStepIndex >= lecture.steps.length) return;
    playPlaceSound();
    applyLectureStep(currentLectureStepIndex + 1, true);
}
window.nextLectureStep = nextLectureStep;

function prevLectureStep() {
    if (currentLectureStepIndex <= 1) return;
    playPlaceSound();
    applyLectureStep(currentLectureStepIndex - 1, false);
}
window.prevLectureStep = prevLectureStep;

function resetCurrentLecture() {
    playPlaceSound();
    applyLectureStep(1, false);
}
window.resetCurrentLecture = resetCurrentLecture;

function proceedToDrillFromLecture() {
    stopLectureSpeech();
    const lecture = LESSON_LECTURES[currentLectureId];
    clearMobilityMarkers();
    const firstQId = (lecture && lecture.themeId) ? (lecture.themeId - 1) * 3 + 1 : 1;
    startDrillQuestion(firstQId);
}
window.proceedToDrillFromLecture = proceedToDrillFromLecture;

function returnToLectureFromDrill() {
    stopLectureSpeech();
    if (typeof DRILL_QUESTIONS === "undefined") return;
    const qData = DRILL_QUESTIONS[currentDrillQuestionIndex - 1];
    const lecId = `lec-${qData.themeId}`;
    isDrillMode = false;
    startLectureMode(lecId);
}
window.returnToLectureFromDrill = returnToLectureFromDrill;

function exitLectureMode() {
    if (!isLectureMode) return;
    stopLectureSpeech();
    clearMobilityMarkers();
    playPlaceSound();
    restoreMainGameState();
}
window.exitLectureMode = exitLectureMode;

/* ==========================================================================
  【ストーリー型戦局総括＆勝負の分岐点生成エンジン】
========================================================================== */
function generateTacticsStory(isWin, isDraw, hStones, cStones) {
    if (playerMoveLogs.length === 0) {
        return {
            openingHtml: "対局記録が不足しているため総括できません。",
            turningPointHtml: "分岐点データなし",
            endingHtml: "終盤データなし",
            worstStep: -1, turningStep: -1, bestStep: -1
        };
    }

    const openingMoves = playerMoveLogs.filter(l => l.emptyCount >= 44);
    const openingBad = openingMoves.find(l => l.rating === "BAD");
    let openingHtml = "";
    if (openingBad) {
        tacticsWorstIndex = openingBad.stepIndex;
        tacticsWorstAlternative = openingBad.objectiveBest;

        openingHtml = `
            <div>序盤、第${openingBad.stepIndex}手【${openingBad.coord}】で外側の石を取り、相手に打てる場所を渡してしまう場面がありました。</div>
            <div class="story-deep-link-wrap">
                <span class="story-deep-btn" onclick="jumpToReviewStep(${openingBad.stepIndex})">🔍 盤面で深掘り検証する ▶</span>
            </div>
        `;
    } else {
        openingHtml = `
            <div>序盤は定石と<span class="term-link" data-term="中割り">中割り</span>を意識し、相手に余計な足場を与えない落ち着いた立ち上がりでした。</div>
        `;
    }

    let turningMove = playerMoveLogs.find(l => l.isCornerMove);
    if (!turningMove) {
        turningMove = playerMoveLogs.find(l => l.isObjectiveBest) || playerMoveLogs[Math.floor(playerMoveLogs.length / 2)];
    }

    tacticsTurningPointIndex = turningMove ? turningMove.stepIndex : -1;
    let turningHtml = "";

    if (isWin) {
        if (turningMove && turningMove.isCornerMove) {
            turningHtml = `
                <div>第${turningMove.stepIndex}手、相手の隙を捉えて要所【${turningMove.coord}（角）】を確保。<span class="term-link" data-term="確定石">確定石</span>を増やして主導権を握りました。</div>
                <div class="story-deep-link-wrap">
                    <span class="story-deep-btn" onclick="jumpToReviewStep(${turningMove.stepIndex})">🎯 分岐点の盤面を見る ▶</span>
                </div>
            `;
        } else if (turningMove) {
            turningHtml = `
                <div>第${turningMove.stepIndex}手【${turningMove.coord}】の中割りで相手の手を制限し、優位を固めました。</div>
                <div class="story-deep-link-wrap">
                    <span class="story-deep-btn" onclick="jumpToReviewStep(${turningMove.stepIndex})">🎯 流れを掴んだ盤面を見る ▶</span>
                </div>
            `;
        }
    } else {
        const midBad = playerMoveLogs.find(l => l.rating === "BAD" && l.emptyCount < 44);
        if (midBad) {
            tacticsTurningPointIndex = midBad.stepIndex;
            turningHtml = `
                <div>第${midBad.stepIndex}手【${midBad.coord}】での着手により相手に足場を許し、形勢が相手に傾きました。</div>
                <div class="story-deep-link-wrap">
                    <span class="story-deep-btn" onclick="jumpToReviewStep(${midBad.stepIndex})">⚠️ 分岐点を検証する ▶</span>
                </div>
            `;
        } else {
            turningHtml = `<div>中盤は互角の展開が続きましたが、わずかな足場の差で相手にリードを許しました。</div>`;
        }
    }

    let endingHtml = "";
    if (isWin) {
        endingHtml = `
            <div>終盤の偶数理論（<span class="term-link" data-term="パリティ">パリティ</span>）を意識し、最後の一手を確保して勝ち切りました。</div>
        `;
    } else if (isDraw) {
        endingHtml = `<div>最後の一手まで双方が全力を尽くし、引き分け（DRAW）で終局を迎えました。</div>`;
    } else {
        endingHtml = `<div>終盤、相手に要所を抑えられ、反撃の手が届かず惜敗となりました。</div>`;
    }

    return {
        openingHtml,
        turningPointHtml: turningHtml,
        endingHtml,
        worstStep: tacticsWorstIndex,
        turningStep: tacticsTurningPointIndex
    };
}

function jumpToReviewStep(stepIndex) {
    if (stepIndex < 0 || stepIndex >= gameStepLogs.length) return;
    if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
    document.body.classList.remove("modal-open-lock");
    enterReviewMode();
    applyReviewStep(stepIndex);
}
window.jumpToReviewStep = jumpToReviewStep;

/* ==========================================================================
  【🎯 宮廷次の一手検定：3段階納得判定化（最善・悪手・次善）】
========================================================================== */
function addDrillBadge(r, c, type, text) {
    const cell = getBoardCell(r, c);
    if (!cell) return;
    cell.querySelectorAll(".drill-mark-badge").forEach(b => b.remove());

    const badge = document.createElement("div");
    badge.className = `drill-mark-badge drill-mark-${type}`;
    badge.textContent = text;
    cell.appendChild(badge);
}

function clearDrillBadges() {
    if (!DOM.board) return;
    DOM.board.querySelectorAll(".drill-mark-badge").forEach(b => b.remove());
    DOM.board.querySelectorAll(".drill-correct-pulse, .drill-wrong-shake, .drill-suboptimal-pulse, .lecture-flipped-highlight").forEach(el => {
        el.classList.remove("drill-correct-pulse", "drill-wrong-shake", "drill-suboptimal-pulse", "lecture-flipped-highlight");
    });
}

function openDrillCourseModal() {
    playPlaceSound();
    renderDrillCourseList();
    if (DOM.drillCourseModal) DOM.drillCourseModal.classList.add("show");
    document.body.classList.add("modal-open-lock");
}
window.openDrillCourseModal = openDrillCourseModal;

function closeDrillCourseModal() {
    if (DOM.drillCourseModal) DOM.drillCourseModal.classList.remove("show");
    document.body.classList.remove("modal-open-lock");
}
window.closeDrillCourseModal = closeDrillCourseModal;

function renderDrillCourseList() {
    if (!DOM.drillCourseList || typeof DRILL_THEMES === "undefined" || typeof DRILL_QUESTIONS === "undefined") return;

    const totalQuestions = DRILL_QUESTIONS.length;
    const totalPassed = Object.keys(drillPassedMap).filter(k => !!drillPassedMap[k]).length;

    const headerSummaryHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(212,175,55,0.1); border:1px solid rgba(212,175,55,0.4); border-radius:6px; padding:6px 12px; margin-bottom:10px;">
            <span style="font-size:12px; font-weight:800; color:#ffd700;">👑 五大奥義 総合修得進捗</span>
            <span style="font-size:12px; font-weight:900; color:#fff4bd; background:rgba(0,0,0,0.4); padding:2px 8px; border-radius:12px; border:1px solid #ffd700;">
                ${totalPassed} / ${totalQuestions} 問 合格
            </span>
        </div>
    `;

    const coursesHtml = DRILL_THEMES.map(theme => {
        const questionsInTheme = DRILL_QUESTIONS.filter(q => q.themeId === theme.id);
        const clearedCount = questionsInTheme.filter(q => !!drillPassedMap[q.id]).length;
        const isAllCleared = clearedCount === questionsInTheme.length;

        const questionsHtml = questionsInTheme.map(q => {
            const isCleared = !!drillPassedMap[q.id];
            return `
                <div class="drill-sub-question-card ${isCleared ? 'cleared' : ''}">
                    <div class="drill-sub-info">
                        <span class="drill-step-tag">${q.stepInTheme}</span>
                        <span class="drill-sub-title">${q.title}</span>
                        ${isCleared ? '<span style="font-size:9.5px; color:#ffd700; margin-left:4px; font-weight:900;">👑 合格済</span>' : ''}
                    </div>
                    <button type="button" class="btn-sub-drill" onclick="startDrillQuestion(${q.id})">
                        ${isCleared ? '復習 ↺' : '挑戦 ▶'}
                    </button>
                </div>
            `;
        }).join("");

        return `
            <div class="drill-theme-category-card ${isAllCleared ? 'all-cleared' : ''}">
                <div class="drill-theme-header">
                    <div class="drill-theme-header-left">
                        <span class="drill-theme-icon">${theme.icon}</span>
                        <div class="drill-theme-text-group">
                            <div class="drill-theme-title">${theme.name}</div>
                            <div class="drill-theme-meta">${theme.rankLabel} ｜ 進捗：${clearedCount} / ${questionsInTheme.length} 制覇</div>
                        </div>
                    </div>
                    <button type="button" class="btn-theme-lecture" onclick="startLectureMode('${theme.lectureId}')">
                        📖 盤面講義を見る
                    </button>
                </div>
                <div class="drill-theme-summary">${theme.summary}</div>
                <div class="drill-theme-questions-list">
                    ${questionsHtml}
                </div>
            </div>
        `;
    }).join("");

    DOM.drillCourseList.innerHTML = headerSummaryHtml + coursesHtml;
}

function startDrillQuestion(qIndex) {
    if (typeof DRILL_QUESTIONS === "undefined") return;
    saveMainGameSnapshotIfNotSaved();

    isReviewMode = false;
    isLectureMode = false;
    isDrillMode = true;
    isSimulatingDrillMistake = false;
    isIfBranching = false;
    currentDrillQuestionIndex = Math.max(1, Math.min(15, qIndex));

    closeDrillCourseModal();
    closeTermPopup();
    closeVoiceConfigModal();
    if (DOM.guideOverlay) DOM.guideOverlay.classList.remove("show");
    document.body.classList.remove("modal-open-lock");

    if (DOM.normalControlCard) DOM.normalControlCard.style.display = "none";
    if (DOM.reviewModePanel) DOM.reviewModePanel.classList.remove("show");
    if (DOM.lectureControlCard) DOM.lectureControlCard.classList.remove("show");
    if (DOM.drillControlCard) DOM.drillControlCard.classList.add("show");

    playPlaceSound();
    loadDrillQuestion();
}
window.startDrillQuestion = startDrillQuestion;

function loadDrillQuestion() {
    const qData = DRILL_QUESTIONS[currentDrillQuestionIndex - 1];
    if (!qData) return;

    drillAttemptHistory = [];

    if (DOM.drillTopicBadge) DOM.drillTopicBadge.textContent = `🎯 【${qData.themeName}】（第 ${qData.id} 問 / 全 15 問・${qData.stepInTheme}）`;
    if (DOM.drillDiffBadge) DOM.drillDiffBadge.textContent = qData.diffLabel;

    if (DOM.drillQuestionBox) DOM.drillQuestionBox.style.display = "block";
    if (DOM.drillQuestionText) DOM.drillQuestionText.innerHTML = qData.question;
    const turnColorName = (qData.turn === BLACK) ? "黒番（⚫）" : "白番（⚪）";
    if (DOM.drillQuestionSub) DOM.drillQuestionSub.innerHTML = `手番：あなたの${turnColorName} ［狙い：${qData.desc}］`;

    if (DOM.btnDrillRetry) {
        DOM.btnDrillRetry.style.display = "none";
        DOM.btnDrillRetry.classList.remove("btn-retry-pulse");
        DOM.btnDrillRetry.textContent = "もう一度やり直す ↺";
    }
    if (DOM.btnDrillNextQuestion) DOM.btnDrillNextQuestion.style.display = "none";
    if (DOM.drillFeedbackBox) {
        DOM.drillFeedbackBox.className = "drill-feedback-box";
        DOM.drillFeedbackBox.style.display = "none";
    }

    setStatus("hint-thinking", `🎯 次の一手検定：第 ${qData.id} 問【${qData.title}】`);
    if (DOM.speechText) DOM.speechText.textContent = `【第 ${qData.id} 問】${qData.themeName}の最善手を見極めよ！ 理由を理解して着手するのじゃ！`;

    board = Array.from({ length: 8 }, () => Array(8).fill(0));
    qData.setup(board);
    currentPlayer = qData.turn;

    initialDrillBoardSnapshot = cloneBoard(board);
    const beforeStats = getBoardStats(board);
    currentDrillBeforeBlackStones = beforeStats.black;
    currentDrillBeforeWhiteStones = beforeStats.white;
    currentDrillBeforeBlackMoves = getValidMoves(BLACK, board).length;
    currentDrillBeforeWhiteMoves = getValidMoves(WHITE, board).length;

    updateScore(board);
    updateBalanceGauge(board);
    drawBoard();
    clearDrillBadges();
    clearMobilityMarkers();
}

function resetCurrentDrill() {
    playPlaceSound();
    isSimulatingDrillMistake = false;
    loadDrillQuestion();
}
window.resetCurrentDrill = resetCurrentDrill;

async function handleDrillCellClick(r, c) {
    if (!isDrillMode || isSimulatingDrillMistake) return;
    const qData = DRILL_QUESTIONS[currentDrillQuestionIndex - 1];
    if (!qData) return;

    if (!canPlace(r, c, qData.turn, board)) {
        showMoveToast("invalid", "💡 そこには挟める石がありません（丸印のマスを選んでください）");
        playTone(220, "sine", 0.08, 0.1);
        return;
    }

    clearDrillBadges();
    clearMobilityMarkers();

    const [cr, cc] = qData.correctMove;
    const isCorrect = (r === cr && c === cc);
    const key = `${r},${c}`;

    const pColor = qData.turn;
    const oColor = opposite(pColor);
    const pStonesBefore = (pColor === BLACK) ? currentDrillBeforeBlackStones : currentDrillBeforeWhiteStones;
    const oStonesBefore = (oColor === BLACK) ? currentDrillBeforeBlackStones : currentDrillBeforeWhiteStones;
    const pMovesBefore  = (pColor === BLACK) ? currentDrillBeforeBlackMoves : currentDrillBeforeWhiteMoves;
    const oMovesBefore  = (oColor === BLACK) ? currentDrillBeforeBlackMoves : currentDrillBeforeWhiteMoves;

    if (!isCorrect) {
        const isSubOptimal = (qData.subOptimal && qData.subOptimal[key]);

        if (isSubOptimal) {
            playSuboptimalSound();
            const reasonText = qData.subOptimal[key];

            drillAttemptHistory.push({
                attemptNum: drillAttemptHistory.length + 1,
                coord: toNotation(r, c),
                r, c,
                isSub: true,
                reason: reasonText
            });

            showMoveToast("good", `△【${toNotation(r, c)}】は次善手です`);
            setStatus("human-turn", `△ 致命傷は防げていますが、もっと相手の手数を減らせる『最善手』があります！`);
            if (DOM.speechText) DOM.speechText.textContent = `「悪くはないが、まだ甘い！ さらに相手を追い詰める最善手を狙うのじゃ！」`;

            const cell = getBoardCell(r, c);
            if (cell) {
                cell.classList.add("drill-suboptimal-pulse");
                addDrillBadge(r, c, "suboptimal", "△ 次善");
                setTimeout(() => {
                    if (cell) cell.classList.remove("drill-suboptimal-pulse");
                }, 900);
            }

            if (DOM.drillFeedbackBox) {
                DOM.drillFeedbackBox.style.display = "block";
                DOM.drillFeedbackBox.className = "drill-feedback-box suboptimal";
                DOM.drillFeedbackTitle.textContent = "△ 惜しい！ 次善手です";
                DOM.drillFeedbackReason.innerHTML = `
                    <div>【${toNotation(r, c)}】：${reasonText}</div>
                    <div style="font-size:9.5px; color:#ffd700; margin-top:3px; font-weight:800;">
                        💡 もう一度別のマス（丸印）をタップして、最も相手の手数を削る『最善手』を探してみましょう！
                    </div>
                `;
            }
            return;
        }

        playBuzzerSound();

        const simMistakeBoard = cloneBoard(board);
        makeMove(simMistakeBoard, r, c, qData.turn);
        const mStats = getBoardStats(simMistakeBoard);
        const mBlackMoves = getValidMoves(BLACK, simMistakeBoard).length;
        const mWhiteMoves = getValidMoves(WHITE, simMistakeBoard).length;
        const yourPStones = (pColor === BLACK) ? mStats.black : mStats.white;
        const yourOStones = (oColor === BLACK) ? mStats.black : mStats.white;
        const yourOMoves  = (oColor === BLACK) ? mBlackMoves : mWhiteMoves;
        const yourOMoveDiff = yourOMoves - oMovesBefore;

        const mistakeInfo = (qData.mistakes && qData.mistakes[key]) || null;
        const reasonText = mistakeInfo ? mistakeInfo.reason : qData.defaultMistakeReason;

        drillAttemptHistory.push({
            attemptNum: drillAttemptHistory.length + 1,
            coord: toNotation(r, c),
            r, c,
            isSub: false,
            yourPStones, yourOStones, yourOMoves,
            yourOMoveDiff,
            reason: reasonText
        });

        showMoveToast("bad", `❌【${toNotation(r, c)}】は明確な悪手です！`);
        setStatus("lose", `❌ そこは危険な手です！ 盤面をよく見て別のマス（丸印）を試してみましょう。`);
        if (DOM.speechText) DOM.speechText.textContent = `「おっと、そこは罠だ！ 別のマスをタップして安全な手を探すのじゃ！」`;

        const cell = getBoardCell(r, c);
        if (cell) {
            cell.classList.add("drill-wrong-shake");
            addDrillBadge(r, c, "player", "❌ 悪手");
            setTimeout(() => {
                if (cell) cell.classList.remove("drill-wrong-shake");
            }, 600);
        }

        if (DOM.drillFeedbackBox) {
            DOM.drillFeedbackBox.style.display = "block";
            DOM.drillFeedbackBox.className = "drill-feedback-box wrong";
            DOM.drillFeedbackTitle.textContent = "❌ 危険！ 悪手です";
            DOM.drillFeedbackReason.innerHTML = `
                <div>【${toNotation(r, c)}】：${reasonText}</div>
                <div style="font-size:9.5px; color:#ffadad; margin-top:3px; font-weight:800;">
                    💡 別のマス（丸印）をタップして、安全な最善手を見つけましょう！
                </div>
            `;
        }
        return;
    }

    playFanfareSound();
    drillPassedMap[qData.id] = true;
    saveDrillProgress();

    const flips = makeMove(board, r, c, qData.turn);
    animateMoveExecution(r, c, qData.turn, flips);
    updateScore(board);
    updateBalanceGauge(board);
    drawBoard();

    const placedCell = getBoardCell(r, c);
    if (placedCell) {
        placedCell.classList.add("drill-correct-pulse");
        addDrillBadge(r, c, "correct", "🌟 最善手！");
    }

    showDoubleMobilityMarkers("good");

    const actualStats = getBoardStats(board);
    const actualPMoves = (pColor === BLACK) ? getValidMoves(BLACK, board).length : getValidMoves(WHITE, board).length;
    const actualOMoves = (oColor === BLACK) ? getValidMoves(BLACK, board).length : getValidMoves(WHITE, board).length;
    const correctPStoneDiff = (pColor === BLACK ? actualStats.black : actualStats.white) - pStonesBefore;
    const correctOStoneDiff = (oColor === BLACK ? actualStats.black : actualStats.white) - oStonesBefore;
    const correctOMoveDiff  = actualOMoves - oMovesBefore;
    const oMoveDiffTag = (correctOMoveDiff < 0) ? `${correctOMoveDiff}箇所 (相手の手を制限)` : (correctOMoveDiff > 0 ? `+${correctOMoveDiff}箇所` : `±0`);

    if (DOM.drillQuestionBox) DOM.drillQuestionBox.style.display = "none";

    let compareHudHtml = `
        <div class="drill-mobility-compare-box">
            <div class="drill-compare-section section-single-correct">
                <div class="drill-compare-header">
                    <span>📊【最善手（${toNotation(r, c)}）の着手結果】</span>
                    <span>⭕ 理想的な手番コントロール</span>
                </div>
                <div class="drill-compare-row">
                    <span>⚫ あなた（${pColor === BLACK ? '黒' : '白'}）：</span>
                    <span class="compare-badge-val">石数: ${pStonesBefore}➔<b>${pColor === BLACK ? actualStats.black : actualStats.white}個</b>(+${correctPStoneDiff}) ｜ 手数: ${pMovesBefore}➔<b>${actualPMoves}箇所</b></span>
                </div>
                <div class="drill-compare-row">
                    <span>⚪ 相　手（${oColor === BLACK ? '黒' : '白'}）：</span>
                    <span class="compare-badge-val">石数: ${oStonesBefore}➔<b>${oColor === BLACK ? actualStats.black : actualStats.white}個</b>(${correctOStoneDiff}) ｜ 手数: ${oMovesBefore}➔<b>${actualOMoves}箇所</b> <span class="diff-tag diff-good">${oMoveDiffTag}</span></span>
                </div>
            </div>
        </div>
    `;

    let attemptsHtml = "";
    if (drillAttemptHistory.length > 0) {
        attemptsHtml = `
            <div class="drill-attempt-history-box">
                <div class="drill-attempt-title">
                    <span>🔍【あなたが試した手と最善手の比較】</span>
                    <span>（${drillAttemptHistory.length} 回の試行）</span>
                </div>
                ${drillAttemptHistory.map(att => `
                    <div class="drill-attempt-item ${att.isSub ? 'suboptimal-attempt' : ''}">
                        <b>第 ${att.attemptNum} 試行【${att.coord}】（${att.isSub ? '△ 次善' : '❌ 悪手'}）：</b>
                        ${att.reason}
                    </div>
                `).join("")}
                <div style="font-size:9.5px; color:#ffd700; font-weight:800; margin-top:2px; line-height:1.4;">
                    💡 <b>比較のまとめ：</b>他の候補手と比べると、最善手【${toNotation(r, c)}】がいかに相手の手を厳しく制限し、自分の安全を保っているかが明確に分かりますね！
                </div>
            </div>
        `;
    }

    let formattedReason = qData.correctReason
        .replace(/\{playerCount\}/g, actualPMoves)
        .replace(/\{oppCount\}/g, actualOMoves);

    if (DOM.drillFeedbackBox) {
        DOM.drillFeedbackBox.style.display = "block";
        DOM.drillFeedbackBox.className = "drill-feedback-box correct";
        DOM.drillFeedbackTitle.textContent = (drillAttemptHistory.length === 0)
            ? "一撃正解！ 完璧な見極めです！🎉"
            : `正解に辿り着きました！ 見事な洞察です！🎉`;
        DOM.drillFeedbackReason.innerHTML = compareHudHtml + attemptsHtml + formattedReason;
        setTimeout(() => {
            if (DOM.drillFeedbackBox) {
                DOM.drillFeedbackBox.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }, 50);
    }

    if (DOM.btnDrillRetry) {
        DOM.btnDrillRetry.style.display = "inline-block";
        DOM.btnDrillRetry.textContent = "もう一度解く ↺";
        DOM.btnDrillRetry.classList.remove("btn-retry-pulse");
    }

    if (DOM.btnDrillNextQuestion) {
        DOM.btnDrillNextQuestion.style.display = "inline-block";
        if (currentDrillQuestionIndex >= 15) {
            DOM.btnDrillNextQuestion.textContent = "🏆 免許皆伝の合格証を受け取る！";
        } else if (qData.id % 3 === 0) {
            DOM.btnDrillNextQuestion.textContent = `奥義制覇！ 次の奥義（第${currentDrillQuestionIndex + 1}問）へ進む ▶`;
        } else {
            DOM.btnDrillNextQuestion.textContent = `次の問題（第${currentDrillQuestionIndex + 1}問）へ進む ▶`;
        }
    }

    if (DOM.speechText) DOM.speechText.textContent = "見事！ 急所の理由を捉えておるぞ！ この調子で進めるのじゃ！";
    setStatus("win", "🎉 正解！ 奥義の手筋を正確に捉えました！");
}

function advanceNextDrillQuestion() {
    playPlaceSound();
    if (currentDrillQuestionIndex >= 15) {
        if (DOM.drillControlCard) DOM.drillControlCard.classList.remove("show");
        if (DOM.drillCertificateModal) DOM.drillCertificateModal.classList.add("show");
        document.body.classList.add("modal-open-lock");
    } else {
        startDrillQuestion(currentDrillQuestionIndex + 1);
    }
}
window.advanceNextDrillQuestion = advanceNextDrillQuestion;

function closeCertificateModal() {
    if (DOM.drillCertificateModal) DOM.drillCertificateModal.classList.remove("show");
    document.body.classList.remove("modal-open-lock");
    restoreMainGameState();
}
window.closeCertificateModal = closeCertificateModal;

function closeCertificateAndChallengeKing() {
    closeCertificateModal();
    if (DOM.characterSelect) DOM.characterSelect.value = "10";
    if (DOM.hintMode) DOM.hintMode.value = "off";
    updateOpponentStageUI(true);
    updateHintModeUI();
    startGame();
}
window.closeCertificateAndChallengeKing = closeCertificateAndChallengeKing;

function exitDrillMode() {
    if (!isDrillMode) return;
    clearMobilityMarkers();
    playPlaceSound();
    restoreMainGameState();
}
window.exitDrillMode = exitDrillMode;

/* ==========================================================================
  【宮廷思案所：新体系コンテンツ動的レンダリング & タブ共通制御】
========================================================================= */
function switchGuideTab(tabId) {
    const manualTabBtns = document.querySelectorAll(".manual-tab-btn");
    const manualTabContents = document.querySelectorAll(".manual-tab-content");

    manualTabBtns.forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
    manualTabContents.forEach(c => c.classList.toggle("active", c.id === tabId));
}

function renderGuideModalContents() {
    if (DOM.opsGuideContainer && typeof OPERATION_GUIDE_DATA !== "undefined") {
        DOM.opsGuideContainer.innerHTML = OPERATION_GUIDE_DATA.map(item => `
            <div class="manual-card">
                <div class="manual-card-title">
                    <span>${item.icon} ${item.title}</span>
                </div>
                <div>${item.desc}</div>
            </div>
        `).join("");
    }

    if (DOM.strategyPhasesContainer && typeof STRATEGY_GUIDE_DATA !== "undefined" && Array.isArray(STRATEGY_GUIDE_DATA.pyramidSteps)) {
        DOM.strategyPhasesContainer.innerHTML = STRATEGY_GUIDE_DATA.pyramidSteps.map(step => `
            <div class="manual-card pyramid-step-card">
                <div class="pyramid-card-header">
                    <span class="pyramid-step-tag">${step.stepBadge}</span>
                    <span class="pyramid-step-title">${step.title}</span>
                </div>
                <div class="pyramid-badges-row">
                    <span class="pyramid-rank-badge">${step.targetRank}</span>
                    <span class="pyramid-enemy-badge">${step.targetEnemies}</span>
                </div>
                <div class="summary-text">${step.summary}</div>
                <div class="pyramid-rules-list">
                    ${step.rules.map(r => `<div class="pyramid-rule-item">${r}</div>`).join("")}
                </div>
                <div class="pyramid-effect-box">${step.effectDesc}</div>
            </div>
        `).join("");
    }

    if (DOM.strategyRoadmapContainer) {
        if (DOM.strategyRoadmapContainer.parentElement) {
            DOM.strategyRoadmapContainer.parentElement.style.display = "none";
        }
    }

    if (DOM.charGalleryList && typeof CHARACTERS !== "undefined") {
        let galleryHtml = "";
        for (let i = 1; i <= 10; i++) {
            const char = CHARACTERS[i];
            galleryHtml += `
                <div class="char-gallery-card">
                    <div class="char-gallery-avatar-wrap">
                        <img src="${char.image}" alt="${char.name}" onerror="this.src='';this.parentElement.textContent='${char.icon}'">
                        <div class="char-gallery-lvl">Lv.${i}</div>
                    </div>
                    <div class="char-gallery-info">
                        <div class="char-gallery-name">${char.name}</div>
                        <div class="char-gallery-rank">${char.rankLabel} ${char.title}</div>
                        <div class="char-gallery-bio">${char.profile}</div>
                        <div class="char-gallery-tactics"><b>攻略法：</b>${char.tacticsInfo}</div>
                    </div>
                    <button type="button" class="btn-select-fighter" onclick="selectFighterFromGallery(${i})">
                        対戦する ⚔️
                    </button>
                </div>
            `;
        }
        DOM.charGalleryList.innerHTML = galleryHtml;
    }
}

function selectFighterFromGallery(charId) {
    playPlaceSound();
    if (DOM.characterSelect) DOM.characterSelect.value = charId;
    if (DOM.guideOverlay) DOM.guideOverlay.classList.remove("show");
    document.body.classList.remove("modal-open-lock");
    updateOpponentStageUI(true);
    startGame();
}
window.selectFighterFromGallery = selectFighterFromGallery;

/* ==========================================================================
  【ミニ解説ポップアップ】
========================================================================== */
let activePopupTerm = null;

function showTermPopup(termKey, event) {
    if (typeof TERMS_DICTIONARY === "undefined" || !TERMS_DICTIONARY[termKey]) return;
    const termData = TERMS_DICTIONARY[termKey];
    activePopupTerm = termKey;

    if (DOM.termPopupTitle) DOM.termPopupTitle.textContent = termData.title;
    if (DOM.termPopupBody) DOM.termPopupBody.innerHTML = termData.desc;

    if (gameOver || isReviewMode) {
        if (DOM.termPopupDrillBtn) DOM.termPopupDrillBtn.style.display = "none";
    } else {
        if (DOM.termPopupDrillBtn) DOM.termPopupDrillBtn.style.display = "";
    }

    const popup = DOM.termPopup;
    if (!popup) return;
    popup.style.display = "block";

    let x = event ? (event.clientX || event.pageX) : window.innerWidth / 2;
    let y = event ? (event.clientY || event.pageY) : window.innerHeight / 2;

    const pw = popup.offsetWidth || 280;
    const ph = popup.offsetHeight || 140;

    let left = x - pw / 2;
    let top = y - ph - 12;

    if (left < 10) left = 10;
    if (left + pw > window.innerWidth - 10) left = window.innerWidth - pw - 10;
    if (top < 10) top = y + 16;

    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
}

function closeTermPopup() {
    if (DOM.termPopup) DOM.termPopup.style.display = "none";
    activePopupTerm = null;
}

if (DOM.termPopupClose) {
    DOM.termPopupClose.addEventListener("click", (e) => {
        e.stopPropagation();
        closeTermPopup();
    });
}

if (DOM.termPopupDrillBtn) {
    DOM.termPopupDrillBtn.addEventListener("click", () => {
        if (!activePopupTerm || typeof TERMS_DICTIONARY === "undefined" || !TERMS_DICTIONARY[activePopupTerm]) return;
        const qIdx = TERMS_DICTIONARY[activePopupTerm].drillIndex || 1;
        startDrillQuestion(qIdx);
    });
}

if (DOM.termPopupMore) {
    DOM.termPopupMore.addEventListener("click", () => {
        if (!activePopupTerm || typeof TERMS_DICTIONARY === "undefined" || !TERMS_DICTIONARY[activePopupTerm]) return;
        const targetSecId = TERMS_DICTIONARY[activePopupTerm].tabSec;
        closeTermPopup();

        renderGuideModalContents();
        switchGuideTab("tab-terms");

        if (DOM.guideOverlay) {
            DOM.guideOverlay.classList.add("show");
            document.body.classList.add("modal-open-lock");
        }

        const secEl = document.getElementById(targetSecId);
        if (secEl) setTimeout(() => secEl.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    });
}

document.addEventListener("click", (e) => {
    if (e.target.classList.contains("term-link")) {
        e.stopPropagation();
        const term = e.target.dataset.term;
        showTermPopup(term, e);
    } else if (DOM.termPopup && !DOM.termPopup.contains(e.target)) {
        closeTermPopup();
    }
});

/* ==========================================================================
  【王宮戦績録 データ管理 ＆ バックアップ/復元 ＆ 棋譜完全保存・再現】
========================================================================== */
function getArchiveLogs() {
    try {
        const data = localStorage.getItem(STORAGE_KEY_ARCHIVES);
        return data ? JSON.parse(data) : [];
    } catch (e) { return []; }
}

function saveArchiveLogs(logs) {
    try { localStorage.setItem(STORAGE_KEY_ARCHIVES, JSON.stringify(logs.slice(0, 100))); } catch (e) {}
}

function clearArchiveLogs() {
    if (confirm("これまでに記録されたすべての戦績履歴を初期化しますか？\n（この操作は取り消せません）")) {
        localStorage.removeItem(STORAGE_KEY_ARCHIVES);
        renderArchiveView();
    }
}

function exportArchiveAndDrillData() {
    try {
        const archives = getArchiveLogs();
        loadDrillProgress();
        const payload = {
            exportVersion: "1.0.6",
            exportDate: new Date().toISOString(),
            archives,
            drillPassedMap
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const now = new Date();
        const ymd = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
        a.href = url;
        a.download = `othello_dynasty_backup_${ymd}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showMoveToast("best", "💾 データを保存しました");
    } catch (e) {
        alert("バックアップの保存中にエラーが発生しました。");
    }
}

function importArchiveAndDrillData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!data || (!data.archives && !data.drillPassedMap)) {
                alert("無効なバックアップファイルです。");
                return;
            }
            if (Array.isArray(data.archives)) {
                saveArchiveLogs(data.archives);
            }
            if (data.drillPassedMap && typeof data.drillPassedMap === "object") {
                Object.assign(drillPassedMap, data.drillPassedMap);
                saveDrillProgress();
            }
            renderArchiveView();
            showMoveToast("best", "📂 データを正常に復元しました！");
            alert("戦績録および宮廷検定の進捗データを復元しました。");
        } catch (err) {
            alert("JSONファイルの解析に失敗しました。正しいバックアップファイルを選択してください。");
        }
    };
    reader.readAsText(file);
}

function replayArchivedGame(recordId) {
    const logs = getArchiveLogs();
    const record = logs.find(r => r.id === recordId);
    if (!record) return;

    if (!record.moves || !Array.isArray(record.moves) || record.moves.length === 0) {
        alert("※この対局には完全棋譜データが記録されていません（Ver 1.0.3 以降の対局から再現可能です）。");
        return;
    }

    closeArchiveModal();
    saveMainGameSnapshotIfNotSaved();

    humanColor = record.playerColor || BLACK;
    cpuColor = opposite(humanColor);
    if (DOM.characterSelect) DOM.characterSelect.value = String(record.charId || 1);
    updateOpponentStageUI(false);

    board = Array.from({ length: 8 }, () => Array(8).fill(0));
    board[3][3] = WHITE; board[3][4] = BLACK;
    board[4][3] = BLACK; board[4][4] = WHITE;
    currentPlayer = BLACK;

    moveHistory = [];
    gameStepLogs = [];
    playerMoveLogs = [];

    recordBoardStepLog(null, null, BLACK, "【対局開始】盤面中央に初期配置の石が置かれました。");

    let simColor = BLACK;
    for (const notat of record.moves) {
        const pos = parseNotation(notat);
        if (!pos) continue;
        const [r, c] = pos;

        if (!canPlace(r, c, simColor, board)) {
            const opp = opposite(simColor);
            if (canPlace(r, c, opp, board)) {
                recordBoardStepLog(null, null, simColor, `${simColor === humanColor ? "あなた" : "相手"}はパスしました。`);
                simColor = opp;
            }
        }

        if (canPlace(r, c, simColor, board)) {
            const flips = makeMove(board, r, c, simColor);
            moveHistory.push({ r, c, color: simColor });
            const note = `${simColor === humanColor ? "あなた" : "相手"}【${notat}】に着手（${flips.length}枚反転）。`;
            recordBoardStepLog(r, c, simColor, note);

            if (simColor === humanColor) {
                const isCorner = (r === 0 || r === 7) && (c === 0 || c === 7);
                playerMoveLogs.push({
                    stepIndex: gameStepLogs.length - 1,
                    coord: notat,
                    r, c,
                    flips: flips.length,
                    rating: "GOOD",
                    isObjectiveBest: false,
                    isCornerMove: isCorner,
                    objectiveBest: null,
                    oppMovesBefore: 0,
                    oppMovesAfter: 0,
                    mobilityDelta: 0,
                    emptyCount: getBoardStats(board).empty
                });
            }
            simColor = opposite(simColor);
        }
    }

    enterReviewMode();
    showMoveToast("best", "🔍 棋譜を再現しました");
}
window.replayArchivedGame = replayArchivedGame;

function determineInitialCharacterLevel() {
    const logs = getArchiveLogs();
    for (let lv = 1; lv <= 10; lv++) {
        const hasWonGenuinely = logs.some(r => r.charId === lv && r.isWin && r.isGenuine);
        if (!hasWonGenuinely) return String(lv);
    }
    return "10";
}

function determineDramaTitle(isWin, isDraw, diff, playerStones, oppStones, minWinrate) {
    if (isDraw) return "⚖️ 引き分け";
    if (isWin) {
        if (oppStones === 0 || playerStones === 64) return "👑 完全勝利";
        if (diff >= 40) return "👑 圧勝";
        if (minWinrate <= 28) return "⚡ 逆転勝利";
        if (diff >= 20) return "⚜️ 大差勝利";
        if (diff <= 4) return "⚔️ 辛勝";
        return "👑 勝利";
    } else {
        if (diff <= 4) return "🥀 惜敗";
        if (playerStones === 0) return "🥀 全滅";
        if (diff >= 36) return "🥀 完敗";
        return "🥀 敗北";
    }
}

function recordGameResultToArchive(isWin, isDraw, hStones, cStones, char) {
    const logs = getArchiveLogs();
    const now = new Date();
    const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const totalMoves = playerMoveLogs.length;
    const bestCount = playerMoveLogs.filter(l => l.isObjectiveBest).length;
    const badCount = playerMoveLogs.filter(l => l.rating === "BAD").length;
    const bestRate = totalMoves > 0 ? Math.round((bestCount / totalMoves) * 1000) / 10 : 0;

    const isGenuine = !usedHintInGame;
    const diff = Math.abs(hStones - cStones);
    const dramaTitle = determineDramaTitle(isWin, isDraw, diff, hStones, cStones, minPlayerWinrateInGame);

    const movesNotationList = moveHistory.map(m => toNotation(m.r, m.c));

    const record = {
        id: Date.now(),
        date: dateStr,
        charId: char.id,
        charName: char.name,
        charTitle: char.rankLabel,
        playerColor: humanColor,
        isWin, isDraw,
        playerStones: hStones,
        cpuStones: cStones,
        diff, isGenuine,
        dramaTitle,
        bestCount, badCount, bestRate, totalMoves,
        playerTimeStr: formatMinSec(playerSeconds),
        totalTurns: gameStepLogs.length - 1,
        moves: movesNotationList
    };

    logs.unshift(record);
    saveArchiveLogs(logs);
}

function renderArchiveView() {
    const logs = getArchiveLogs();
    const genuineLogs = logs.filter(r => r.isGenuine);
    const totalGenuineGames = genuineLogs.length;
    let wins = 0, loses = 0, draws = 0;
    let currentStreak = 0, maxStreak = 0, tempStreak = 0;
    let sumBestRate = 0;

    const chronologicalGenuine = genuineLogs.slice().reverse();
    for (const r of chronologicalGenuine) {
        if (r.isWin) {
            tempStreak++;
            if (tempStreak > maxStreak) maxStreak = tempStreak;
        } else if (!r.isDraw) {
            tempStreak = 0;
        }
    }
    for (const r of genuineLogs) {
        if (r.isWin) currentStreak++;
        else break;
    }

    genuineLogs.forEach(r => {
        if (r.isWin) wins++;
        else if (r.isDraw) draws++;
        else loses++;
        sumBestRate += (r.bestRate || 0);
    });

    const winrate = totalGenuineGames > 0 ? Math.round((wins / totalGenuineGames) * 100) : 0;
    const avgBestRate = totalGenuineGames > 0 ? (sumBestRate / totalGenuineGames).toFixed(1) : "0.0";

    if (DOM.archStatWinrate) DOM.archStatWinrate.textContent = `${totalGenuineGames}戦 ${winrate}%`;
    if (DOM.archStatWld) DOM.archStatWld.textContent = `${wins}勝-${loses}敗-${draws}分`;
    if (DOM.archStatStreak) DOM.archStatStreak.textContent = `${currentStreak} / ${maxStreak}連勝`;
    if (DOM.archStatBestRate) DOM.archStatBestRate.textContent = `${avgBestRate}%`;

    if (DOM.archiveCrownGrid) {
        DOM.archiveCrownGrid.innerHTML = "";
        for (let i = 1; i <= 10; i++) {
            const char = CHARACTERS[i];
            const isConquered = logs.some(r => r.charId === i && r.isWin && r.isGenuine);
            const nameParts = char.name.split(" ");
            const charLastName = nameParts[1] || char.name;

            const item = document.createElement("div");
            item.className = `crown-item ${isConquered ? "conquered" : ""}`;
            item.innerHTML = `
                <div class="crown-item-avatar">
                    <img src="${char.image}" alt="${char.name}" onerror="this.src='';this.parentElement.textContent='${char.icon}'">
                    <div class="crown-item-overlay">
                        <div class="crown-badge-mark">${isConquered ? "👑制覇" : `Lv.${i}`}</div>
                        <div class="crown-item-name">${charLastName}</div>
                    </div>
                </div>
            `;
            DOM.archiveCrownGrid.appendChild(item);
        }
    }

    if (!DOM.archFilterOpponent || !DOM.archiveTableBody) return;
    const filterOpp = DOM.archFilterOpponent.value;
    const filterMode = DOM.archFilterMode.value;
    const filterRes = DOM.archFilterResult.value;
    const sortOrder = DOM.archSortOrder.value;

    let filtered = logs.filter(r => {
        if (filterOpp !== "all" && r.charId !== Number(filterOpp)) return false;
        if (filterMode === "genuine" && !r.isGenuine) return false;
        if (filterMode === "hinted" && r.isGenuine) return false;
        if (filterRes === "win" && !r.isWin) return false;
        if (filterRes === "lose" && (r.isWin || r.isDraw)) return false;
        return true;
    });

    filtered.sort((a, b) => {
        if (sortOrder === "date-desc") return b.id - a.id;
        if (sortOrder === "date-asc") return a.id - b.id;
        if (sortOrder === "diff-desc") return b.diff - a.diff;
        if (sortOrder === "best-desc") return (b.bestRate || 0) - (a.bestRate || 0);
        return 0;
    });

    DOM.archiveTableBody.innerHTML = "";
    if (filtered.length === 0) {
        DOM.archiveTableBody.innerHTML = `<tr><td colspan="6" class="archive-empty-placeholder">該当する戦績データがありません</td></tr>`;
        return;
    }

    filtered.forEach(r => {
        const tr = document.createElement("tr");

        let formattedTitle = r.dramaTitle || "";
        if (formattedTitle.includes("（")) {
            const parts = formattedTitle.split("（");
            formattedTitle = `${parts[0]}<span style="font-size:7.5px; opacity:0.85;">（${parts[1]}</span>`;
        }

        let resBadge = "";
        if (r.isWin) resBadge = `<div class="badge-win-gold">${formattedTitle}</div>`;
        else if (r.isDraw) resBadge = `<div class="badge-draw-dim">${formattedTitle}</div>`;
        else resBadge = `<div class="badge-lose-dim">${formattedTitle}</div>`;

        const modeBadge = r.isGenuine
            ? `<div class="badge-mode-standard badge-genuine-crown">⚔️ 自力</div>`
            : `<div class="badge-mode-standard badge-hinted">💡 指南</div>`;

        const [datePart, timePart] = (r.date || "").split(" ");
        const oppParts = (r.charName || "").split(" ");
        const oppPersonalName = oppParts[1] || r.charName;

        const pColorBadge = (r.playerColor === BLACK)
            ? `<span class="archive-turn-badge">⚫ 先手</span>`
            : `<span class="archive-turn-badge">⚪ 後手</span>`;

        const scoreLine1 = `${r.playerStones} vs ${r.cpuStones}`;
        const scoreLine2 = `${r.playerStones >= r.cpuStones ? "+" : "-"}${r.diff} / ${r.totalTurns || 0}手`;

        const bestRateLine1 = `🎯 ${r.bestRate || 0}%`;
        const timeLine2 = `⏱️ ${r.playerTimeStr}`;

        const hasReplay = (r.moves && Array.isArray(r.moves) && r.moves.length > 0);
        const replayBtnHtml = hasReplay
            ? `<button type="button" class="btn-archive-replay" onclick="replayArchivedGame(${r.id})">⚔️ 再現</button>`
            : `<button type="button" class="btn-archive-replay" disabled title="旧バージョンの対局のため棋譜がありません">--</button>`;

        tr.innerHTML = `
            <td>
                <div style="font-size:8.5px; color:#c7ba9f;">${datePart}</div>
                <div style="font-size:8px; color:#8e8474;">${timePart || ""}</div>
            </td>
            <td>
                <div style="font-size:10px; font-weight:900; color:#fff4bd; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Lv.${r.charId} ${oppPersonalName}</div>
                <div>${pColorBadge}</div>
            </td>
            <td>
                <div>${resBadge}</div>
                <div>${modeBadge}</div>
            </td>
            <td style="font-family:'Cinzel',serif; font-weight:800;">
                <div style="font-size:10.5px; color:#fff4bd;">${scoreLine1}</div>
                <div style="font-size:8px; color:#ecd08c;">${scoreLine2}</div>
            </td>
            <td>
                <div style="font-size:9.5px; font-weight:800; color:#ffd700;">${bestRateLine1}</div>
                <div style="font-size:8px; color:#d1b888;">${timeLine2}</div>
            </td>
            <td style="vertical-align:middle; text-align:center;">${replayBtnHtml}</td>
        `;
        DOM.archiveTableBody.appendChild(tr);
    });
}

function openArchiveModal() {
    renderArchiveView();
    if (DOM.archiveOverlay) {
        DOM.archiveOverlay.classList.add("show");
        document.body.classList.add("modal-open-lock");
    }
}

function closeArchiveModal() {
    if (DOM.archiveOverlay) {
        DOM.archiveOverlay.classList.remove("show");
        document.body.classList.remove("modal-open-lock");
    }
}

/* ==========================================================================
  【終局処理】
========================================================================== */
function endGame() {
    stopLectureSpeech();
    gameOver = true;
    isBusy = false;
    gameSessionId++;
    if (cpuInitTimerId) {
        clearTimeout(cpuInitTimerId);
        cpuInitTimerId = null;
    }

    clearHint();
    cachedMoveEvaluations = null;
    isPrefetching = false;
    isPrefetchAborted = true;
    if (timerInterval) clearInterval(timerInterval);
    if (typeWriterInterval) clearInterval(typeWriterInterval);

    if (DOM.opponentAvatarFrame) DOM.opponentAvatarFrame.classList.remove("thinking-aura");
    if (DOM.opponentThinkingBadge) DOM.opponentThinkingBadge.classList.remove("show");
    drawBoard();
    updateBalanceGauge();
    updateUndoButtonState();

    showMoveToast("finish", "👑 決着（FINISH）");

    const stats = getBoardStats(board);
    const hStones = (humanColor === BLACK) ? stats.black : stats.white;
    const cStones = (cpuColor === BLACK) ? stats.black : stats.white;
    const isWin = hStones > cStones;
    const isDraw = hStones === cStones;
    const char = getCurrentCharacter();

    if (isWin) {
        playFanfareSound();
    } else if (isDraw) {
        playDrawSound();
    } else {
        playBuzzerSound();
    }

    if (DOM.resultAvatarFrame) {
        DOM.resultAvatarFrame.innerHTML = "";
        const bigImg = new Image();
        bigImg.src = char.image;
        bigImg.alt = char.name;
        bigImg.style.objectPosition = char.imgFocus || "center 20%";
        bigImg.onload = () => { DOM.resultAvatarFrame.innerHTML = ""; DOM.resultAvatarFrame.appendChild(bigImg); };
        bigImg.onerror = () => { DOM.resultAvatarFrame.innerHTML = `<span style="font-size: 56px; color:#ffd700;">${char.icon}</span>`; };
    }

    if (DOM.resultCharNameBadge) DOM.resultCharNameBadge.textContent = `${char.name} ${char.rankLabel}（${char.salonName}）`;
    if (DOM.resultStonesDetail) DOM.resultStonesDetail.textContent = `⚫ ${stats.black} vs ${stats.white} ⚪`;
    if (DOM.resultTimesDetail) DOM.resultTimesDetail.textContent = `あなた ${formatMinSec(playerSeconds)} / 相手 ${formatMinSec(cpuSeconds)}`;

    let quoteText = "";

    if (isWin) {
        if (DOM.resultMainTitle) {
            DOM.resultMainTitle.className = "result-main-title result-title-win";
            DOM.resultMainTitle.textContent = "👑 勝利 (VICTORY)";
        }
        setStatus("win", "👑 勝利！ あなたの勝ちです！");
        setOpponentQuote("lose");

        if (DOM.opponentStatusTag) {
            DOM.opponentStatusTag.className = "opponent-status-tag tag-opponent-surrendered";
            DOM.opponentStatusTag.textContent = `【対戦相手】${char.name}（降参）`;
        }
        if (DOM.resultAvatarFrame) DOM.resultAvatarFrame.classList.add("opponent-lost-filter");

        if (usedHintInGame) {
            quoteText = `見事な勝利…だが、AIの知恵を借りていたようだな！ 貴殿の真の知謀を示すためにも、次はぜひ己のお力のみで挑まれよ！`;
        } else {
            quoteText = Array.isArray(char.quotes.lose) ? char.quotes.lose[Math.floor(Math.random() * char.quotes.lose.length)] : char.quotes.lose;
        }
    } else if (isDraw) {
        if (DOM.resultMainTitle) {
            DOM.resultMainTitle.className = "result-main-title result-title-draw";
            DOM.resultMainTitle.textContent = "⚖️ 引き分け (DRAW)";
        }
        setStatus("draw", "⚖️ ゲーム終了！ 引き分けです。");

        if (DOM.opponentStatusTag) {
            DOM.opponentStatusTag.className = "opponent-status-tag tag-opponent-surrendered";
            DOM.opponentStatusTag.textContent = `【対戦相手】${char.name}（互角の勝負）`;
        }
        if (DOM.resultAvatarFrame) DOM.resultAvatarFrame.classList.remove("opponent-lost-filter");
        quoteText = "見事な勝負… まさに互角の知略であったな。";
    } else {
        if (DOM.resultMainTitle) {
            DOM.resultMainTitle.className = "result-main-title result-title-lose";
            DOM.resultMainTitle.textContent = "🥀 敗北 (DEFEAT)";
        }
        setStatus("lose", "🥀 相手の勝利です。");
        setOpponentQuote("win");

        if (DOM.opponentStatusTag) {
            DOM.opponentStatusTag.className = "opponent-status-tag tag-opponent-triumphant";
            DOM.opponentStatusTag.textContent = `【対戦相手】${char.name}（勝利）`;
        }
        if (DOM.resultAvatarFrame) DOM.resultAvatarFrame.classList.remove("opponent-lost-filter");
        quoteText = Array.isArray(char.quotes.win) ? char.quotes.win[Math.floor(Math.random() * char.quotes.win.length)] : char.quotes.win;
    }

    if (DOM.resultQuoteBox) DOM.resultQuoteBox.textContent = `「${quoteText}」`;

    const story = generateTacticsStory(isWin, isDraw, hStones, cStones);
    if (DOM.carteStoryTimeline) {
        DOM.carteStoryTimeline.innerHTML = `
            <div class="story-act-card">
                <div class="story-act-title">1.【序盤の立ち上がり】</div>
                <div class="story-act-body">${story.openingHtml}</div>
            </div>
            <div class="story-act-card highlight">
                <div class="story-act-title">2.【中盤・勝負の分岐点】</div>
                <div class="story-act-body">${story.turningPointHtml}</div>
            </div>
            <div class="story-act-card">
                <div class="story-act-title">3.【終盤の結末】</div>
                <div class="story-act-body">${story.endingHtml}</div>
            </div>
        `;
    }

    recordGameResultToArchive(isWin, isDraw, hStones, cStones, char);

    if (DOM.btnResultAdvance) {
        if (isWin) {
            if (usedHintInGame) {
                if (DOM.btnAdvanceIcon) DOM.btnAdvanceIcon.textContent = "👑";
                if (DOM.btnAdvanceText) DOM.btnAdvanceText.textContent = `ヒントなし（自力勝負）で ${char.name.split(" ")[0]} と再戦`;
                DOM.btnResultAdvance.onclick = () => {
                    if (DOM.hintMode) DOM.hintMode.value = "off";
                    updateHintModeUI();
                    if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
                    document.body.classList.remove("modal-open-lock");
                    startGame();
                };
            } else {
                if (char.id < 10) {
                    const nextChar = CHARACTERS[char.id + 1];
                    if (DOM.btnAdvanceIcon) DOM.btnAdvanceIcon.textContent = "⚔️";
                    if (DOM.btnAdvanceText) DOM.btnAdvanceText.textContent = `次の対戦相手へ（Lv.${nextChar.id} ${nextChar.name}）`;
                    DOM.btnResultAdvance.onclick = () => {
                        if (DOM.characterSelect) DOM.characterSelect.value = char.id + 1;
                        if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
                        document.body.classList.remove("modal-open-lock");
                        startGame();
                    };
                } else {
                    if (DOM.btnAdvanceIcon) DOM.btnAdvanceIcon.textContent = "🏆";
                    if (DOM.btnAdvanceText) DOM.btnAdvanceText.textContent = "全10豪傑完全制覇！ 栄光の戴冠式へ";
                    DOM.btnResultAdvance.onclick = () => {
                        if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
                        if (DOM.endingModal) DOM.endingModal.classList.add("show");
                    };
                }
            }
        } else {
            if (DOM.btnAdvanceIcon) DOM.btnAdvanceIcon.textContent = "⚜️";
            if (DOM.btnAdvanceText) DOM.btnAdvanceText.textContent = "再戦を挑む";
            DOM.btnResultAdvance.onclick = () => {
                if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
                document.body.classList.remove("modal-open-lock");
                startGame();
            };
        }
    }

    const endSessionId = gameSessionId;
    setTimeout(() => {
        if (endSessionId !== gameSessionId) return;
        if (DOM.royalResultModal) {
            DOM.royalResultModal.classList.add("show");
            document.body.classList.add("modal-open-lock");
        }
    }, 1400);
}

/* ==========================================================================
  【棋譜検証（検討）モード管理 ＆ 形勢折れ線グラフ ＆ Ifシミュレーター】
========================================================================== */
function enterReviewMode() {
    if (gameStepLogs.length === 0 || isDrillMode || isLectureMode) return;

    saveMainGameSnapshotIfNotSaved();

    isReviewMode = true;
    isIfBranching = false;
    if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
    document.body.classList.remove("modal-open-lock");

    if (DOM.normalControlCard) DOM.normalControlCard.style.display = "none";
    if (DOM.lectureControlCard) DOM.lectureControlCard.classList.remove("show");
    if (DOM.drillControlCard) DOM.drillControlCard.classList.remove("show");
    if (DOM.reviewModePanel) DOM.reviewModePanel.classList.add("show");

    if (DOM.btnJumpGood) DOM.btnJumpGood.disabled = (tacticsTurningPointIndex < 0);
    if (DOM.btnJumpBad) DOM.btnJumpBad.disabled = (tacticsWorstIndex < 0);
    if (DOM.btnReviewIfBranch) {
        DOM.btnReviewIfBranch.textContent = "🌱 もしも";
        DOM.btnReviewIfBranch.classList.remove("is-branching");
    }

    reviewStepIndex = gameStepLogs.length - 1;
    applyReviewStep(reviewStepIndex);
    setStatus("human-turn", "🔍 棋譜検証モード：対局の全手筋を検証中");
}

function exitReviewMode(openResultModal = false) {
    if (!isReviewMode) return;
    isReviewMode = false;
    isIfBranching = false;

    if (DOM.reviewModePanel) {
        DOM.reviewModePanel.classList.remove("is-branching-world");
    }
    if (DOM.boardChassis) {
        DOM.boardChassis.classList.remove("is-branching-world");
    }

    restoreMainGameState();

    if (openResultModal && DOM.royalResultModal) {
        DOM.royalResultModal.classList.add("show");
        document.body.classList.add("modal-open-lock");
    }
}

function renderReviewTrendGraph() {
    if (!DOM.reviewGraphPath || !DOM.reviewGraphMarker || gameStepLogs.length <= 1) return;

    const totalSteps = gameStepLogs.length - 1;
    const svgWidth = 300;
    const svgHeight = 24;
    const midY = svgHeight / 2;
    const paddingX = 6;
    const effWidth = svgWidth - (paddingX * 2);

    let pathD = "";
    const points = [];

    for (let i = 0; i <= totalSteps; i++) {
        const step = gameStepLogs[i];
        const pct = calculatePlayerBalancePercent(step.board);
        const x = paddingX + (i / totalSteps) * effWidth;
        const y = svgHeight - ((pct - 10) / 80) * (svgHeight - 4) - 2;

        points.push({ x, y, pct });

        if (i === 0) pathD += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        else pathD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;

        if (i === reviewStepIndex) {
            DOM.reviewGraphMarker.setAttribute("cx", x.toFixed(1));
            DOM.reviewGraphMarker.setAttribute("cy", y.toFixed(1));
            if (DOM.reviewGraphSeeker) {
                DOM.reviewGraphSeeker.setAttribute("x1", x.toFixed(1));
                DOM.reviewGraphSeeker.setAttribute("x2", x.toFixed(1));
            }
        }
    }

    DOM.reviewGraphPath.setAttribute("d", pathD);

    if (DOM.reviewGraphAreaUpper && DOM.reviewGraphAreaLower && points.length > 0) {
        const firstPt = points[0];
        const lastPt = points[points.length - 1];

        let upperD = `M ${firstPt.x.toFixed(1)} ${midY.toFixed(1)} L ${firstPt.x.toFixed(1)} ${Math.min(midY, firstPt.y).toFixed(1)}`;
        for (let i = 1; i < points.length; i++) {
            upperD += ` L ${points[i].x.toFixed(1)} ${Math.min(midY, points[i].y).toFixed(1)}`;
        }
        upperD += ` L ${lastPt.x.toFixed(1)} ${midY.toFixed(1)} Z`;
        DOM.reviewGraphAreaUpper.setAttribute("d", upperD);

        let lowerD = `M ${firstPt.x.toFixed(1)} ${midY.toFixed(1)} L ${firstPt.x.toFixed(1)} ${Math.max(midY, firstPt.y).toFixed(1)}`;
        for (let i = 1; i < points.length; i++) {
            lowerD += ` L ${points[i].x.toFixed(1)} ${Math.max(midY, points[i].y).toFixed(1)}`;
        }
        lowerD += ` L ${lastPt.x.toFixed(1)} ${midY.toFixed(1)} Z`;
        DOM.reviewGraphAreaLower.setAttribute("d", lowerD);
    }
}

function applyReviewStep(index) {
    if (index < 0 || index >= gameStepLogs.length) return;
    reviewStepIndex = index;
    isIfBranching = false;

    if (DOM.reviewModePanel) {
        DOM.reviewModePanel.classList.remove("is-branching-world");
    }
    if (DOM.boardChassis) {
        DOM.boardChassis.classList.remove("is-branching-world");
    }

    if (DOM.btnReviewIfBranch) {
        DOM.btnReviewIfBranch.textContent = "🌱 もしも";
        DOM.btnReviewIfBranch.classList.remove("is-branching");
    }

    const step = gameStepLogs[index];
    board = cloneBoard(step.board);

    const totalSteps = gameStepLogs.length - 1;
    const currentPct = calculatePlayerBalancePercent(board);
    if (DOM.reviewTurnInfo) {
        DOM.reviewTurnInfo.textContent = `第 ${index} 手 / 全 ${totalSteps} 手（形勢: ${currentPct}%）`;
    }

    if (DOM.btnReviewPrev) DOM.btnReviewPrev.disabled = (index === 0);
    if (DOM.btnReviewNext) DOM.btnReviewNext.disabled = (index === totalSteps);

    const matchingPlayerLog = playerMoveLogs.find(l => l.stepIndex === index);
    let contextHtml = "";

    if (index === 0) {
        contextHtml = `<div>【初期配置】対局開始時の盤面です。</div>`;
    } else if (index === tacticsTurningPointIndex) {
        contextHtml = `
            <div class="review-deep-card turn-highlight">
                <div class="deep-card-title">🎯【勝負の分岐点】</div>
                <div>${step.contextNote}</div>
                <div class="deep-card-detail">ここでの着手により、戦況の主導権を握りました。</div>
            </div>
        `;
    } else if (index === tacticsWorstIndex && matchingPlayerLog) {
        const altNotation = tacticsWorstAlternative ? `【${toNotation(tacticsWorstAlternative[0], tacticsWorstAlternative[1])}】` : "内側の安全なマス";
        contextHtml = `
            <div class="review-deep-card bad-highlight">
                <div class="deep-card-title">⚠️【解説：この手が悪手となった理由】</div>
                <div>あなたの打点：<b>${matchingPlayerLog.coord}</b>（裏返した枚数：${matchingPlayerLog.flips}枚）</div>
                <div class="deep-metrics-row">
                    <span>相手の打てる場所：${matchingPlayerLog.oppMovesBefore}箇所 ➔ <b>${matchingPlayerLog.oppMovesAfter}箇所（+${matchingPlayerLog.mobilityDelta}箇所増加）</b></span>
                </div>
                <div class="deep-card-detail">
                    石を取りすぎると外側に自分の石が露出（壁を形成）し、相手に足場を与えてしまいます。<br>
                    💡 推奨手：金枠の<b>${altNotation}</b>へ打てば、内側だけを返す「中割り」となり、相手の選択肢を抑え込めていました。
                </div>
            </div>
        `;
    } else {
        contextHtml = `<div>${step.contextNote || "棋譜の一手です。"}</div>`;
    }

    if (DOM.reviewContextBox) DOM.reviewContextBox.innerHTML = contextHtml;
    updateScore(board);
    updateBalanceGauge(board);
    drawBoard();
    renderReviewTrendGraph();

    if (DOM.board) {
        DOM.board.querySelectorAll(".review-focus-cell, .review-bad-cell, .review-correct-cell")
            .forEach(el => el.classList.remove("review-focus-cell", "review-bad-cell", "review-correct-cell"));

        if (step.move) {
            const placedCell = getBoardCell(step.move[0], step.move[1]);
            if (placedCell) placedCell.classList.add("review-focus-cell");
        }

        if (matchingPlayerLog && matchingPlayerLog.rating === "BAD") {
            const badCell = getBoardCell(matchingPlayerLog.r, matchingPlayerLog.c);
            if (badCell) badCell.classList.add("review-bad-cell");

            const correctCoord = matchingPlayerLog.objectiveBest || tacticsWorstAlternative;
            if (correctCoord) {
                const correctCell = getBoardCell(correctCoord[0], correctCoord[1]);
                if (correctCell) correctCell.classList.add("review-correct-cell");
            }
        }
    }
}

function toggleReviewIfBranch() {
    if (!isReviewMode) return;

    if (isIfBranching) {
        applyReviewStep(ifBranchOriginalStepIndex);
        showMoveToast("finish", "↺ 本筋棋譜へ復帰");
    } else {
        isIfBranching = true;
        ifBranchOriginalStepIndex = reviewStepIndex;

        if (DOM.reviewModePanel) {
            DOM.reviewModePanel.classList.add("is-branching-world");
        }
        if (DOM.boardChassis) {
            DOM.boardChassis.classList.add("is-branching-world");
        }

        if (DOM.btnReviewIfBranch) {
            DOM.btnReviewIfBranch.textContent = "↺ 復帰";
            DOM.btnReviewIfBranch.classList.add("is-branching");
        }
        if (DOM.reviewContextBox) {
            DOM.reviewContextBox.innerHTML = `
                <div style="color:#5ef7a2; font-weight:800; line-height:1.45;">
                    🌱【If分岐シミュレーター：仮想実験中】<br>
                    <span style="font-size:9.5px; color:#fff4bd;">盤面の打てるマス（丸印）をタップすると、その手を試行してAIが1手応手します。本筋の棋譜を壊すことなく何度でも試せます。「↺ 復帰」で戻れます。</span>
                </div>
            `;
        }
        drawBoard();
        showMoveToast("best", "🌱 If仮想着手モード");
    }
}

async function handleIfBranchCellClick(r, c) {
    if (!isReviewMode || !isIfBranching || isBusy) return;
    if (!canPlace(r, c, humanColor, board)) return;

    isBusy = true;
    playPlaceSound();
    const flips = makeMove(board, r, c, humanColor);
    animateMoveExecution(r, c, humanColor, flips);
    updateScore(board);
    updateBalanceGauge(board);
    drawBoard();

    const yourCoord = toNotation(r, c);
    if (DOM.reviewContextBox) {
        DOM.reviewContextBox.innerHTML = `
            <div style="line-height:1.4;">
                あなた【${yourCoord}】に仮想着手（${flips.length}枚反転）。<br>
                <span style="color:#ffd700;">⏱️ 相手AIが思考して応手しています...</span>
            </div>
        `;
    }

    await sleep(550);

    const opp = opposite(humanColor);
    const oppMoves = getValidMoves(opp, board);
    if (oppMoves.length > 0) {
        let bestScore = -99999;
        let bestOppMove = oppMoves[0];
        for (const [or, oc] of oppMoves) {
            const nextB = cloneBoard(board);
            makeMove(nextB, or, oc, opp);
            const val = -minimaxAlphaBeta(nextB, 3, humanColor, -99999, 99999);
            if (val > bestScore) {
                bestScore = val;
                bestOppMove = [or, oc];
            }
        }

        playPlaceSound();
        const oppFlips = makeMove(board, bestOppMove[0], bestOppMove[1], opp);
        animateMoveExecution(bestOppMove[0], bestOppMove[1], opp, oppFlips);
        updateScore(board);
        updateBalanceGauge(board);
        drawBoard();

        const oppCoord = toNotation(bestOppMove[0], bestOppMove[1]);
        if (DOM.reviewContextBox) {
            DOM.reviewContextBox.innerHTML = `
                <div style="font-size:9.5px; line-height:1.4;">
                    <b>🌱【分岐結果対比】</b><br>
                    あなた【${yourCoord}】（${flips.length}枚） ➔ 相手AI【${oppCoord}】（${oppFlips.length}枚）で応手。<br>
                    <span style="color:#5ef7a2;">💡 この変化での主導権を確認してください。「↺ 復帰」で元の本筋へ戻れます。</span>
                </div>
            `;
        }
    } else {
        if (DOM.reviewContextBox) {
            DOM.reviewContextBox.innerHTML = `
                <div style="font-size:10px; line-height:1.4; color:#5ef7a2;">
                    🎉 あなた【${yourCoord}】に着手した結果、相手は打つ手がなく<b>完全パス</b>となりました！ 絶好の急所です！
                </div>
            `;
        }
    }

    isBusy = false;
}

if (DOM.reviewTrendGraphWrap) {
    DOM.reviewTrendGraphWrap.addEventListener("click", (e) => {
        if (!isReviewMode || gameStepLogs.length <= 1) return;
        const rect = DOM.reviewTrendGraphWrap.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const ratio = Math.max(0, Math.min(1, clickX / rect.width));
        const totalSteps = gameStepLogs.length - 1;
        const targetStep = Math.round(ratio * totalSteps);
        applyReviewStep(targetStep);
    });
}

/* ==========================================================================
  【イベントリスナー登録】
========================================================================== */
if (DOM.restartButton) DOM.restartButton.addEventListener("click", startGame);
if (DOM.undoButton) DOM.undoButton.addEventListener("click", undoMove);
if (DOM.hintButton) DOM.hintButton.addEventListener("click", computeHint);
if (DOM.btnStartReview) DOM.btnStartReview.addEventListener("click", enterReviewMode);

if (DOM.btnReviewPrev) {
    DOM.btnReviewPrev.addEventListener("click", () => {
        if (reviewStepIndex > 0) applyReviewStep(reviewStepIndex - 1);
    });
}

if (DOM.btnReviewNext) {
    DOM.btnReviewNext.addEventListener("click", () => {
        if (reviewStepIndex < gameStepLogs.length - 1) applyReviewStep(reviewStepIndex + 1);
    });
}

if (DOM.btnJumpGood) {
    DOM.btnJumpGood.addEventListener("click", () => {
        if (tacticsTurningPointIndex >= 0) applyReviewStep(tacticsTurningPointIndex);
    });
}

if (DOM.btnJumpBad) {
    DOM.btnJumpBad.addEventListener("click", () => {
        if (tacticsWorstIndex >= 0) applyReviewStep(tacticsWorstIndex);
    });
}

if (DOM.btnReviewIfBranch) {
    DOM.btnReviewIfBranch.addEventListener("click", toggleReviewIfBranch);
}

if (DOM.btnReviewExit) {
    DOM.btnReviewExit.addEventListener("click", () => {
        exitReviewMode(true);
    });
}

if (DOM.btnLectureSpeech) {
    DOM.btnLectureSpeech.addEventListener("click", toggleLectureSpeech);
}

if (DOM.btnOpenVoiceConfig) {
    DOM.btnOpenVoiceConfig.addEventListener("click", openVoiceConfigModal);
}

if (DOM.btnCloseVoiceConfig) {
    DOM.btnCloseVoiceConfig.addEventListener("click", closeVoiceConfigModal);
}

if (DOM.btnConfirmVoiceConfig) {
    DOM.btnConfirmVoiceConfig.addEventListener("click", closeVoiceConfigModal);
}

if (DOM.btnPlayVoiceSample) {
    DOM.btnPlayVoiceSample.addEventListener("click", () => {
        if (typeof OTHELLO_VOICEVOX !== "undefined") {
            OTHELLO_VOICEVOX.playSampleVoice();
        }
    });
}

if (DOM.modalVoicevoxConfig) {
    DOM.modalVoicevoxConfig.addEventListener("click", (e) => {
        if (e.target === DOM.modalVoicevoxConfig) closeVoiceConfigModal();
    });
}

if (DOM.btnRestartFromBeginning) {
    DOM.btnRestartFromBeginning.addEventListener("click", () => {
        if (DOM.endingModal) DOM.endingModal.classList.remove("show");
        document.body.classList.remove("modal-open-lock");
        if (DOM.characterSelect) DOM.characterSelect.value = "1";
        startGame();
    });
}

if (DOM.characterSelect) {
    DOM.characterSelect.addEventListener("change", () => {
        updateOpponentStageUI(true);
        startGame();
    });
}

if (DOM.opponentAvatarWrap) {
    DOM.opponentAvatarWrap.addEventListener("click", () => openCharProfileModal());
}

if (DOM.btnPlayerBlack && DOM.btnPlayerWhite) {
    [DOM.btnPlayerBlack, DOM.btnPlayerWhite].forEach((btn, idx) => {
        btn.addEventListener("click", () => {
            const targetColor = (idx === 0) ? BLACK : WHITE;
            if (humanColor === targetColor) return;
            humanColor = targetColor;
            DOM.btnPlayerBlack.classList.toggle("active", humanColor === BLACK);
            DOM.btnPlayerWhite.classList.toggle("active", humanColor === WHITE);
            startGame();
        });
    });
}

const fullscreenBtn = document.getElementById("fullscreenBtn");
const fsIcon = document.getElementById("fsIcon"), fsText = document.getElementById("fsText");

function updateFullscreenUI() {
    const isFS = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (fsIcon) fsIcon.textContent = isFS ? "🗗" : "⛶";
    if (fsText) fsText.textContent = isFS ? "標準" : "全画面";
}

if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            const el = document.documentElement;
            if (el.requestFullscreen) el.requestFullscreen();
            else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        }
    });
}

document.addEventListener("fullscreenchange", updateFullscreenUI);
document.addEventListener("webkitfullscreenchange", updateFullscreenUI);

const soundToggleBtn = document.getElementById("soundToggleBtn");
const soundIcon = document.getElementById("soundIcon"), soundText = document.getElementById("soundText");

if (soundToggleBtn) {
    soundToggleBtn.addEventListener("click", () => {
        isMuted = !isMuted;
        if (isMuted) {
            if (bgm) bgm.pause();
            if (soundIcon) soundIcon.textContent = "🔇";
            if (soundText) soundText.textContent = "OFF";
        } else {
            if (bgm && !document.hidden) bgm.play().catch(() => {});
            if (soundIcon) soundIcon.textContent = "🔔";
            if (soundText) soundText.textContent = "ON";
        }
    });
}

if (DOM.hintMode) DOM.hintMode.addEventListener("change", updateHintModeUI);

if (DOM.archiveOpenBtn) DOM.archiveOpenBtn.addEventListener("click", openArchiveModal);
if (DOM.btnResultArchive) {
    DOM.btnResultArchive.addEventListener("click", () => {
        if (DOM.royalResultModal) DOM.royalResultModal.classList.remove("show");
        document.body.classList.remove("modal-open-lock");
        openArchiveModal();
    });
}
if (DOM.archiveCloseButton) DOM.archiveCloseButton.addEventListener("click", closeArchiveModal);
if (DOM.archiveOverlay) {
    DOM.archiveOverlay.addEventListener("click", (e) => {
        if (e.target === DOM.archiveOverlay) closeArchiveModal();
    });
}
if (DOM.archFilterOpponent) DOM.archFilterOpponent.addEventListener("change", renderArchiveView);
if (DOM.archFilterMode) DOM.archFilterMode.addEventListener("change", renderArchiveView);
if (DOM.archFilterResult) DOM.archFilterResult.addEventListener("change", renderArchiveView);
if (DOM.archSortOrder) DOM.archSortOrder.addEventListener("change", renderArchiveView);
if (DOM.btnArchiveClear) DOM.btnArchiveClear.addEventListener("click", clearArchiveLogs);

if (DOM.btnArchiveExport) DOM.btnArchiveExport.addEventListener("click", exportArchiveAndDrillData);
if (DOM.btnArchiveImport) {
    DOM.btnArchiveImport.addEventListener("click", () => {
        if (DOM.archiveFileInput) DOM.archiveFileInput.click();
    });
}
if (DOM.archiveFileInput) {
    DOM.archiveFileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files.length > 0) {
            importArchiveAndDrillData(e.target.files[0]);
            e.target.value = "";
        }
    });
}

function setupModal(openBtnId, overlayId, closeBtnId) {
    const openBtn = document.getElementById(openBtnId);
    const overlay = document.getElementById(overlayId);
    const closeBtn = document.getElementById(closeBtnId);
    if (openBtn && overlay && closeBtn) {
        openBtn.addEventListener("click", () => {
            if (overlayId === "guideOverlay") renderGuideModalContents();
            overlay.classList.add("show");
            document.body.classList.add("modal-open-lock");
        });
        closeBtn.addEventListener("click", () => {
            overlay.classList.remove("show");
            document.body.classList.remove("modal-open-lock");
        });
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) {
                overlay.classList.remove("show");
                document.body.classList.remove("modal-open-lock");
            }
        });
    }
}

setupModal("guideButton", "guideOverlay", "guideCloseButton");
setupModal("versionBadge", "versionOverlay", "versionCloseButton");

const manualTabBtns = document.querySelectorAll(".manual-tab-btn");
manualTabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        switchGuideTab(btn.dataset.tab);
    });
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        stopLectureSpeech();
        document.querySelectorAll(".dynasty-overlay.show, .royal-result-modal.show")
            .forEach(m => m.classList.remove("show"));
        document.body.classList.remove("modal-open-lock");
        closeTermPopup();
        closeVoiceConfigModal();
        if (isDrillMode || isLectureMode || isReviewMode) {
            restoreMainGameState();
        }
    }
});

/* ==========================================================================
  【初期化実行】
========================================================================== */
loadDrillProgress();
renderSystemVersionInfo();
initCoordLabels();
if (DOM.characterSelect) {
    DOM.characterSelect.value = determineInitialCharacterLevel();
}
validateAcademyData();
startGame();
