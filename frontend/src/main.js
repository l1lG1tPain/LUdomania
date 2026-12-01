// frontend/src/main.js

// 🧪 Поддержка локального тестирования
import './local-dev.js';

import { auth, db, telegramUserId } from "./firebase.js";
import { signInWithCustomToken, onAuthStateChanged, signOut } from "firebase/auth";
import { isMockAuthed, getMockUser } from './local-dev.js';
import { getShopItem, getUpgradeCounts, getPurchasePatch, getLuck, getSlotsTotal } from './shopLogic.js';
import { renderLeagues, renderLevels } from './progressView.js';
import {
    doc,
    getDoc,
    setDoc,
    updateDoc,
    onSnapshot,
    increment,
    serverTimestamp,
    collection,
    deleteDoc,
    runTransaction,
    getDocs,
} from "firebase/firestore";

import {
    MACHINES,
    PRIZES,
    COLLECTIONS,
    RARITY_META,
    calculateLevelState,
    randomFrom,
} from "./gameConfig.js";
import {
    checkAndUnlockCollections,
    applyCollectionBonuses,
    calculateTotalClickPower,
    calculateTotalWinAmount,
} from "./profileLogic.js";

import {
    buildProfileViewModel,
    renderProfileFromUserDoc,
    updateProfileCollectionValue,
    updateProfileGameStats,
    renderOpenedCollections,
} from "./profileLogic.js";

import { getLeague, LEAGUES } from "./leagueLogic.js";
import { initProfileLeaderboards } from "./leaderboardLogic.js";
import { getCollectorRank } from "./ranksLogic.js";

import imgBronze from "./assets/LudoMoney.png";
import imgSilver from "./assets/LudoMoney_2.png";
import imgGold from "./assets/LudoMoney.png";
import imgPlatinum from "./assets/LudoMoney_4.png";
import imgDiamond from "./assets/LudoMoney.png";

import { initCoinflip } from "./games/coinflip.js";
import { initMines }    from "./games/mines.js";
import { initDice }     from "./games/dice.js";

// ==================== DOM-элементы ====================

// Авторизация
const loginBtn = document.getElementById("login");
const authLoaderEl = document.getElementById("authLoader");

// Профильный хедер
const profileAvatarEl = document.getElementById("profileAvatar");
const profileNameEl   = document.getElementById("profileName");
const profileIdEl     = document.getElementById("profileId");
const headerBalanceEl = document.getElementById("headerBalance");
const headerLevelEl   = document.getElementById("headerLevel");

// Статистика FARM
const playerLevelEl       = document.getElementById("playerLevel");
const levelProgressBar    = document.getElementById("levelProgressBar");
const levelHintEl         = document.getElementById("levelHint");
const farmClickPowerEl    = document.getElementById("farmClickPower");
const farmTotalClicksEl   = document.getElementById("farmTotalClicks");
const farmLeagueEl        = document.getElementById("farmLeague");
const clickPowerDisplayEl = document.getElementById("clickPowerDisplay");
const floatingTextsEl     = document.getElementById("floatingTextsContainer");
const authScreenEl        = document.getElementById("authScreen");

// Визуал, завязанный на лигу
const bigClickImg                  = document.getElementById("bigClick");
const profileLvlBadgeEls = document.querySelectorAll(".profile-lvl-badge");
const profileLeagueChipEl         = document.getElementById("profilePageLeague");
const profileLeagueProgressFillEl = document.getElementById("profileLeagueProgressFill");

// Игровые элементы
const bigClickArea  = document.getElementById("bigClickArea");

// Mini-games / Inventory
const machinesEl  = document.getElementById("machines");
const inventoryEl = document.getElementById("inventory");
const slotFreeLink = document.querySelector(".slot-free-link");
// табы и вьюхи инвентаря
const inventoryTabAllBtn         = document.getElementById("inventoryTabAll");
const inventoryTabCollectionsBtn = document.getElementById("inventoryTabCollections");
const inventoryAllViewEl         = document.getElementById("inventoryAll");
const inventoryCollectionsEl     = document.getElementById("inventoryCollections");
const collectionsContainerEl     = document.getElementById("collectionsContainer");

// Рейтинг
const leaderboardList           = document.getElementById("leaderboardList");
const leaderboardTabLevelBtn    = document.getElementById("pageLeaderboardTabLevel");
const leaderboardTabWealthBtn   = document.getElementById("pageLeaderboardTabWealth");
const leaderboardTabCollectionBtn = document.getElementById("pageLeaderboardTabCollection");

// Навигация
const bottomNavItems = document.querySelectorAll(".bottom-nav .nav-item");
const pages          = document.querySelectorAll(".page");

// overlay автомата
const machineOverlayEl      = document.getElementById("machineOverlay");
const machineCloseBtn       = document.getElementById("machineCloseBtn");
const machinePlayBtn        = document.getElementById("machinePlayBtn");
const machinePlayAgainBtn   = document.getElementById("machinePlayAgainBtn");
const machineTitleEl        = document.getElementById("machineTitle");
const machinePriceEl        = document.getElementById("machinePrice");
const machinePrizeStripEl   = document.getElementById("machinePrizeStrip");
const machineResultEl       = document.getElementById("machineResult");
const machineResultEmojiEl  = document.getElementById("machineResultEmoji");
const machineResultTextEl   = document.getElementById("machineResultText");
const machineStatsSummaryEl = document.getElementById("machineStatsSummary");
const machineCarriageEl     = document.getElementById("machineCarriage");
const carriageRopeEl        = document.getElementById("carriageRope");
const machineClawEl         = document.getElementById("machineClaw");
const clawJawLeftEl         = document.getElementById("clawJawLeft");
const clawJawRightEl        = document.getElementById("clawJawRight");
const clawPrizeEl           = document.getElementById("clawPrize");
const glassPrizePileEl      = document.getElementById("glassPrizePile");
const machineStatusEl       = document.getElementById("machineStatus");
const joystickBallEl        = document.getElementById("joystickBall");

// inventory модалки
const inventoryModalEl              = document.getElementById("inventoryModal");
const inventoryModalCloseBtn        = document.getElementById("inventoryModalClose");
const inventoryModalEmojiEl         = document.getElementById("inventoryModalEmoji");
const inventoryModalNameEl          = document.getElementById("inventoryModalName");
const inventoryModalRarityEl        = document.getElementById("inventoryModalRarity");
const inventoryModalValueEl         = document.getElementById("inventoryModalValue");
const inventoryModalProgressFillEl  = document.getElementById("inventoryModalProgressFill");
const inventoryModalProgressTextEl  = document.getElementById("inventoryModalProgressText");
const invSellBtn1  = document.getElementById("inventorySell1");
const invSellBtn10 = document.getElementById("inventorySell10");
const invSellBtnAll= document.getElementById("inventorySellAll");

// модалка подтверждения продажи
const sellConfirmModalEl  = document.getElementById("sellConfirmModal");
const sellConfirmTextEl   = document.getElementById("sellConfirmText");
const sellConfirmYesBtn   = document.getElementById("sellConfirmYes");
const sellConfirmNoBtn    = document.getElementById("sellConfirmNo");

// Кнопки открытия игр (добавь в HTML карточки игр)
document.getElementById("openCoinflip")?.addEventListener("click", () => coinflip.open());
document.getElementById("openMines")?.addEventListener("click",    () => mines.open());
document.getElementById("openDice")?.addEventListener("click",     () => dice.open());



// ==================== Состояние ====================

let uid            = null;
let userRef        = null;
let clickPower     = 1;
let balance        = 0;
let totalClicks    = 0;
let currentLevel   = 0;
let authInProgress = false;
let totalEarned        = 0;
let upgradeCounts      = getUpgradeCounts();
let inventoryCount     = 0;
let purchaseInProgress = false;

// Mock-вход (только localhost): состояние живёт в localStorage, в Firestore ничего не пишется
const IS_MOCK = ["localhost", "127.0.0.1"].includes(window.location.hostname) && isMockAuthed();
const MOCK_STATE_KEY = "ludomania_mock_state";
// бонусы от коллекций
let clickMultiplier          = 1;
let sellBonusMultiplier      = 1;
let upgradeDiscountMultiplier= 1;
let openedCollections      = [];  // массив ID открытых коллекций
let machineWinBonusMap       = {};
let dailyRewardMultiplier    = 1;
let passiveIncomePerClick    = 0;

let totalCollectionValue = 0;

let lastInventoryItems     = [];
let currentInventoryItem   = null;
let pendingSellAmount      = null;

let globalMachineStats = {};
let userMachineStats   = {};

// порядок редкостей для группировки
const RARITY_ORDER = {
    legendary: 0,
    relic:     0,
    epic:      1,
    mythical:  1,
    rare:      2,
    uncommon:  4,
    common:    5,
};

const getToken = () => auth.currentUser?.getIdToken();
const getBalance = () => balance;
const onBalanceChange = (newBal) => {
    balance = newBal;
    renderStatsFromState();
};

const coinflip = initCoinflip({ getBalance, getToken, onBalanceChange });
const mines    = initMines({ getBalance, getToken, onBalanceChange });
const dice     = initDice({ getBalance, getToken, onBalanceChange });

// В начале main.js
const API_BASE = "https://ludomania.onrender.com";
const BOT_USERNAME = "LUdomania_app_bot";

// Функция для запуска процесса в браузере
async function startBrowserAuth() {
    try {
        loginBtn.innerText = "Генерация кода...";
        // 1. Пингуем твой сервер по внешнему IP
        const resp = await fetch(`${API_BASE}/auth/browser/start`, { method: 'POST' });
        const { code } = await resp.json();

        // 2. Кидаем юзера в телегу (диплинк)
        window.open(`https://t.me/${BOT_USERNAME}?start=${code}`, '_blank');

        loginBtn.innerText = "Подтвердите в Telegram";

        // 3. Опрос (поллинг)
        const poll = setInterval(async () => {
            try {
                const pResp = await fetch(`${API_BASE}/auth/browser/poll?code=${code}`);
                const data = await pResp.json();

                if (data.status === 'linked' && data.token) {
                    clearInterval(poll);
                    await signInWithCustomToken(auth, data.token);
                    setAuthScreen(false);
                }
            } catch (e) { /* тихо ждем */ }
        }, 3000);
    } catch (err) {
        console.error("Auth error:", err);
        loginBtn.innerText = "Ошибка (проверь CORS)";
    }
}

// ==================== Буфер кликов ====================

const ACTIVE_FLUSH_MS  = 7000;
const PASSIVE_FLUSH_MS = 15000;
const FLUSH_BATCH_THRESHOLD = 300;

let farmBuffer = {
    balanceDelta:     0,
    totalClicksDelta: 0,
    totalEarnedDelta: 0,
};

let farmBufferFlushTimer = null;
let lastClickTimestamp   = 0;

async function flushFarmBuffer(reason = "timer") {
    if (!userRef || !uid) return;

    const {
        balanceDelta,
        totalClicksDelta,
        totalEarnedDelta,
    } = farmBuffer;

    if (!balanceDelta && !totalClicksDelta && !totalEarnedDelta) {
        farmBufferFlushTimer = null;
        return;
    }

    farmBuffer = {
        balanceDelta:     0,
        totalClicksDelta: 0,
        totalEarnedDelta: 0,
    };
    farmBufferFlushTimer = null;

    try {
        await updateDoc(userRef, {
            ...(balanceDelta     ? { balance:     increment(balanceDelta) }     : {}),
            ...(totalClicksDelta ? { totalClicks: increment(totalClicksDelta) } : {}),
            ...(totalEarnedDelta ? { totalEarned: increment(totalEarnedDelta) } : {}),
        });
    } catch (e) {
        console.error("flushFarmBuffer error", reason, e);
    }
}

function scheduleFarmBufferFlush() {
    if (!userRef || !uid) return;

    const now = Date.now();

    if (farmBuffer.totalClicksDelta >= FLUSH_BATCH_THRESHOLD) {
        flushFarmBuffer("threshold");
        return;
    }

    if (farmBufferFlushTimer) return;

    const msSinceLastClick = now - lastClickTimestamp;

    const useActiveTimer =
        farmBuffer.totalClicksDelta > 0 &&
        msSinceLastClick <= ACTIVE_FLUSH_MS;

    farmBufferFlushTimer = setTimeout(() => {
        flushFarmBuffer(useActiveTimer ? "active-timer" : "passive-timer");
    }, useActiveTimer ? ACTIVE_FLUSH_MS : PASSIVE_FLUSH_MS);
}

// ==================== Утилиты ====================

function recomputeAggregateMachineStats() {
    let myGames     = 0;
    let myWins      = 0;
    let globalGames = 0;
    let globalWins  = 0;

    Object.values(userMachineStats).forEach((s) => {
        myGames += s.spins || 0;
        myWins  += s.wins  || 0;
    });

    Object.values(globalMachineStats).forEach((s) => {
        globalGames += s.totalSpins || 0;
        globalWins  += s.totalWins  || 0;
    });

    const myWinrate     = myGames > 0 ? (myWins / myGames) * 100 : 0;
    const globalWinrate = globalGames > 0 ? (globalWins / globalGames) * 100 : 0;

    updateProfileGameStats({
        myGames,
        myWins,
        myWinrate,
        globalGames,
        globalWins,
        globalWinrate,
    });
}

function formatLM(raw) {
    // всегда округляем баланс до целого перед отображением
    const num = Math.round(raw);

    if (num < 10000) return String(num);

    const units = [
        { v: 1e9, s: "b" },
        { v: 1e6, s: "m" },
        { v: 1e3, s: "k" },
    ];

    for (const u of units) {
        if (num >= u.v) {
            const base = num / u.v;
            let txt = base.toFixed(base < 10 ? 1 : 0) + u.s;
            if (txt.length > 5) txt = base.toFixed(0) + u.s;
            return txt;
        }
    }

    return String(num);
}


function showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    const toasts = container.querySelectorAll('.toast');
    if (toasts.length > 3) {
        const oldToast = toasts[0];
        oldToast.style.opacity = '0';
        setTimeout(() => oldToast.remove(), 300);
    }
    
    // Автоматическое удаление через 4 секунды
    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }
    }, 4000);
}

// Level Up уведомление
function showLevelUp(newLevel) {
    const overlay = document.createElement('div');
    overlay.className = 'level-up-overlay';
    overlay.innerHTML = `
        <div class="level-up-box">
            <h2>🎉 LEVEL UP!</h2>
            <div class="level-number">${newLevel}</div>
            <p>Новый уровень достигнут!</p>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // Удаляем через 2 секунды
    setTimeout(() => {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 300);
    }, 2000);
    
    // Звук уведомления (если захочешь потом добавить)
    console.log('🎉 Level Up!', newLevel);
}

function isTelegramWebApp() {
    if (!window.Telegram || !window.Telegram.WebApp) return false;
    const initData = window.Telegram.WebApp.initData;
    return typeof initData === "string" && initData.length > 0;
}

// ==================== Лигозависимый визуал ====================
// --- классы лиг
const LEAGUE_CLASSES = LEAGUES.map((l) => `league-${l.id}`);

// цвета/картинки по лигам уже есть выше:
const LEAGUE_THEME_CONFIG = {
    wood:     { buttonSrc: imgBronze },
    bronze:   { buttonSrc: imgBronze },
    silver:   { buttonSrc: imgSilver },
    gold:     { buttonSrc: imgGold },
    platinum: { buttonSrc: imgPlatinum },
};

// === применяем визуал лиги ===
function applyLeagueVisuals(league) {
    const leagueId    = league?.id || "wood";
    const leagueClass = `league-${leagueId}`;

    const applyToEl = (el) => {
        if (!el || !el.classList) return;
        LEAGUE_CLASSES.forEach((cls) => el.classList.remove(cls));
        el.classList.add(leagueClass);
    };

    // прогресс-бар уровня и прогресс лиги
    applyToEl(levelProgressBar);
    applyToEl(profileLeagueProgressFillEl);

    // все бейджи уровня (в хедере и в профиле)
    profileLvlBadgeEls.forEach(applyToEl);

    // чип лиги в профиле
    applyToEl(profileLeagueChipEl);

    // большая кнопка (монета) — картинка по лиге
    const theme = LEAGUE_THEME_CONFIG[leagueId] || LEAGUE_THEME_CONFIG.platinum;
    if (bigClickImg && theme?.buttonSrc && bigClickImg.src !== theme.buttonSrc) {
        bigClickImg.src = theme.buttonSrc;
    }
}




// ==================== Визуал приза (emoji / img) ====================

function renderPrizeIcon(targetEl, prizeId, fallbackEmoji = "🎁") {
    if (!targetEl) return;

    const prize = PRIZES[prizeId];

    while (targetEl.firstChild) {
        targetEl.removeChild(targetEl.firstChild);
    }

    if (prize && prize.type === "nft" && prize.imageUrl) {
        const img = document.createElement("img");
        img.src = prize.imageUrl;
        img.alt = prize.name || prizeId;
        img.loading = "lazy";
        img.className = "prize-icon-img";
        targetEl.appendChild(img);
    } else {
        const span = document.createElement("span");
        span.textContent = (prize && prize.emoji) || fallbackEmoji;
        targetEl.appendChild(span);
    }
}

// ==================== Клик-баблы (+N) ====================

const MAX_FLOATING = 8;

function spawnClickBubble(x, y, gain) {
    if (!floatingTextsEl) return;

    while (floatingTextsEl.childElementCount >= MAX_FLOATING) {
        floatingTextsEl.firstElementChild.remove();
    }

    const bubble = document.createElement("span");
    bubble.className = "floating-text";
    bubble.textContent = `+${gain}`;
    bubble.style.left = `${x}px`;
    bubble.style.top  = `${y}px`;
    floatingTextsEl.appendChild(bubble);
    bubble.addEventListener("animationend", () => bubble.remove());
}

// ==================== Навигация ====================

function setActivePage(targetId) {
    pages.forEach((p) => {
        if (p.id === targetId) p.classList.add("active");
        else p.classList.remove("active");
    });

    bottomNavItems.forEach((item) => {
        if (item.dataset.target === targetId) item.classList.add("active");
        else item.classList.remove("active");
    });

    window.scrollTo(0, 0);
}

bottomNavItems.forEach((item) => {
    item.addEventListener("click", () => {
        const target = item.dataset.target;
        if (!target) return;
        setActivePage(target);
    });
});

function openProfilePage() {
    setActivePage("pageProfile");
}

if (profileAvatarEl) {
    profileAvatarEl.addEventListener("click", openProfilePage);
}
if (profileNameEl) {
    profileNameEl.addEventListener("click", openProfilePage);
}

if (profileIdEl) {
    profileIdEl.addEventListener("click", openProfilePage);
}

// ==================== Игровые утилиты ====================

function getClickGain() {
    return Math.max(1, Math.round(clickPower * clickMultiplier + (passiveIncomePerClick || 0)));
}

// Шанс автомата: база + бонус коллекций + удача игрока (MECHANICS §8.3), не выше 95%
function getMachineChance(machine) {
    const chance = (machine.winChance || 0)
        + (machineWinBonusMap[machine.id] || 0)
        + getLuck(currentLevel, upgradeCounts.luck) / 100;
    return Math.min(0.95, Math.max(0, chance));
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

const PIP_COUNT = 10;

// 10 делений шкалы = потолок следующего уровня: куплено / доступно / закрыто уровнем
function renderPips(id, bought, cap, nextCap) {
    const el = document.getElementById(id);
    if (!el) return;
    const key = `${bought}/${cap}/${nextCap}`;
    if (el.dataset.key === key) return;
    el.dataset.key = key;

    const scale = Math.max(1, nextCap) / PIP_COUNT;
    el.innerHTML = Array.from({ length: PIP_COUNT }, (_, i) => {
        const pos = (i + 1) * scale;
        const state = pos <= bought ? "purchased" : pos <= cap ? "available" : "locked";
        return `<span class="pip ${state}"></span>`;
    }).join("");
}

const SHOP_KINDS = { click: "shopClick", slots: "shopSlots", luck: "shopLuck" };

function renderShop() {
    Object.entries(SHOP_KINDS).forEach(([kind, prefix]) => {
        const item = getShopItem(kind, currentLevel, upgradeCounts, upgradeDiscountMultiplier);
        const next = getShopItem(kind, currentLevel + 1, upgradeCounts);
        const maxed = item.bought >= item.cap;

        renderPips(`${prefix}Pips`, item.bought, item.cap, next.cap);
        setText(`${prefix}LevelFrom`, item.bought);
        setText(`${prefix}LevelTo`, maxed ? "MAX" : item.bought + 1);

        const btn = document.getElementById(`${prefix}BuyBtn`);
        if (!btn) return;
        const label = maxed ? "MAX УР." : `${formatLM(item.price)} LM`;
        if (btn.textContent !== label) btn.textContent = label;
        btn.classList.toggle("poor", !maxed && balance < item.price);
        btn.disabled = maxed;
    });

    const slotsTotal = getSlotsTotal(currentLevel, upgradeCounts.slots);
    const slotItem   = getShopItem("slots", currentLevel, upgradeCounts);
    const slotsCap   = getSlotsTotal(currentLevel, Math.max(slotItem.cap, slotItem.bought));
    const luck       = getLuck(currentLevel, upgradeCounts.luck);
    const click      = getShopItem("click", currentLevel, upgradeCounts, upgradeDiscountMultiplier);

    setText("shopClickPowerCurrent", clickPower);
    setText("shopSlotsCurrent", slotsTotal);
    setText("shopSlotsMax", slotsCap);
    setText("shopLuckCurrent", luck);

    setText("shopClickCost", click.bought >= click.cap ? "MAX" : formatLM(click.price));
    setText("shopSlotsInfo", `${inventoryCount}/${slotsTotal}`);
    setText("shopLuckInfo", `${luck}%`);

    setText("inventorySlotsUsed", inventoryCount);
    setText("inventorySlotsTotal", slotsTotal);
    setText("inventorySlotsFree", Math.max(0, slotsTotal - inventoryCount));
    setText("inventorySlotsAvailable", slotsCap - slotsTotal);
    const fill = document.getElementById("slotProgressFill");
    if (fill) fill.style.width = `${Math.min(100, (inventoryCount / slotsTotal) * 100)}%`;
}

function renderStatsFromState(levelStateOverride) {
    const ls     = levelStateOverride || calculateLevelState(totalClicks);
    const league = getLeague(totalEarned);
    currentLevel = ls.level;

    if (playerLevelEl)       playerLevelEl.textContent       = ls.level;
    if (headerLevelEl)       headerLevelEl.textContent       = ls.level;
    if (headerBalanceEl)     headerBalanceEl.textContent     = formatLM(balance);
    if (farmClickPowerEl)    farmClickPowerEl.textContent    = formatLM(getClickGain());
    if (farmTotalClicksEl)   farmTotalClicksEl.textContent   = formatLM(totalClicks);
    if (farmLeagueEl)        farmLeagueEl.textContent        = league.name;
    if (clickPowerDisplayEl) clickPowerDisplayEl.textContent = getClickGain();

    if (levelProgressBar) {
        levelProgressBar.style.width =
            `${Math.round((ls.progress || 0) * 100)}%`;
    }

    // 🔥 тут привязываем все цвета/тени к текущей лиге
    applyLeagueVisuals(league);

    if (levelHintEl) {
        const leftClicks = Math.max(0, (ls.required ?? 0) - (ls.current ?? 0));
        levelHintEl.textContent = `Осталось: ${leftClicks} кликов`;
    }

    renderShop();
}

// ==================== Левел-ап ====================

function onLevelChange(oldLevel, newLevel, levelState) {
    if (newLevel <= oldLevel) {
        currentLevel = newLevel;
        return;
    }

    currentLevel = newLevel;
    
    // Показываем Level Up анимацию
    showLevelUp(newLevel);

    const newlyUnlocked = MACHINES.filter((m) => {
        const min = m.minLevel ?? 0;
        return min > oldLevel && min <= newLevel;
    });

    let msg = `🎉 Новый уровень ${newLevel}!`;
    if (newlyUnlocked.length) {
        const names = newlyUnlocked.map((m) => m.name).join(", ");
        msg += ` Доступны автоматы: ${names}`;
    }

    showToast(msg);
    renderMachines();

    if (newlyUnlocked.length) {
        setActivePage("pageMiniGames");
    }
}

// ==================== Статистика автоматов ====================

let globalStatsSubscribed = false;

function subscribeGlobalMachineStats() {
    if (globalStatsSubscribed) return;
    globalStatsSubscribed = true;

    const statsCol = collection(db, "machine_stats");
    onSnapshot(
        statsCol,
        (snap) => {
            const map = { ...globalMachineStats };
            snap.docChanges().forEach((change) => {
                const id = change.doc.id;
                if (change.type === "removed") {
                    delete map[id];
                } else {
                    map[id] = change.doc.data();
                }
            });
            globalMachineStats = map;
            renderMachines();
            recomputeAggregateMachineStats();
        },
        (err) => console.error("machine_stats subscribe error", err)
    );
}

function subscribeUserMachineStats(userUid) {
    const colRef = collection(db, "users", userUid, "machineStats");
    onSnapshot(
        colRef,
        (snap) => {
            const map = {};
            snap.forEach((d) => {
                map[d.id] = d.data();
            });
            userMachineStats = map;
            renderMachines();
            recomputeAggregateMachineStats();
        },
        (err) => console.error("user machineStats subscribe error", err)
    );
}

function updateMachineStatsSummary(machineId) {
    if (!machineStatsSummaryEl || !machineId) return;

    const g = globalMachineStats[machineId] || {};
    const u = userMachineStats[machineId]   || {};

    const totalSpinsGlobal = g.totalSpins || 0;
    const totalWinsGlobal  = g.totalWins  || 0;

    const totalSpinsUser = u.spins || 0;
    const totalWinsUser  = u.wins  || 0;

    const userWinRate   = totalSpinsUser   > 0 ? (totalWinsUser   / totalSpinsUser)   * 100 : 0;
    const globalWinRate = totalSpinsGlobal > 0 ? (totalWinsGlobal / totalSpinsGlobal) * 100 : 0;

    const bonusChance = machineWinBonusMap[machineId] || 0;
    const bonusPct    = Math.round(bonusChance * 100);

    machineStatsSummaryEl.innerHTML = `
      <div class="machine-stats-row">
        <span class="label">Баланс:</span>
        <span class="value">${formatLM(balance)} LM</span>
      </div>
      <div class="machine-stats-row">
        <span class="label">Мои игры:</span>
        <span class="value">${totalSpinsUser} (побед ${totalWinsUser}, ${userWinRate.toFixed(0)}%)</span>
      </div>
      <div class="machine-stats-row">
        <span class="label">Все игры:</span>
        <span class="value">${totalSpinsGlobal}</span>
      </div>
      <div class="machine-stats-row">
        <span class="label">Всего побед:</span>
        <span class="value">${totalWinsGlobal} (${globalWinRate.toFixed(0)}%)</span>
      </div>
      ${bonusPct > 0 ? `
      <div class="machine-stats-row">
        <span class="label">Бонус от коллекций:</span>
        <span class="value">+${bonusPct}% к шансу</span>
      </div>` : ``}
    `;
}

function describeCollectionBonus(bonus) {
    if (!bonus || typeof bonus !== "object") {
        return "Особый бонус коллекции";
    }

    // удобный хелпер: берём percent, если задан, иначе считаем из value (0.12 -> 12%)
    const getPercent = () => {
        if (bonus.percent != null) return bonus.percent;
        if (bonus.value   != null) return bonus.value * 100;
        return 0;
    };

    if (bonus.type === "clickMultiplier") {
        const value = bonus.value ?? 1;
        return `Бонус: множитель клика x${value}`;
    }

    if (bonus.type === "machineWinBonus") {
        const machine = MACHINES.find(m => m.id === bonus.machineId);
        const name = machine?.name || "автомата";
        const pct  = getPercent();
        return `Бонус: +${pct.toFixed(0)}% к шансу выигрыша ${name}`;
    }

    if (bonus.type === "sellBonus") {
        const pct = getPercent();
        return `Бонус: +${pct.toFixed(0)}% к цене продажи предметов`;
    }

    if (bonus.type === "upgradeDiscount") {
        const pct = getPercent();
        return `Бонус: −${pct.toFixed(0)}% к стоимости апгрейда клика`;
    }

    if (bonus.type === "dailyRewardMultiplier") {
        const value = bonus.value ?? 1;
        return `Бонус: ежедневная награда x${value.toFixed(1)}`;
    }

    if (bonus.type === "globalMultiplier") {
        const value = bonus.value ?? 1;
        return `Бонус: глобальный множитель наград x${value.toFixed(2)}`;
    }

    if (bonus.type === "passiveIncome") {
        const v = bonus.value ?? 0;
        return `Бонус: пассивный доход +${formatLM(v)} LM за клик`;
    }

    return bonus.description || "Особый бонус коллекции";
}



// ==================== Коллекции и бонусы ====================

function recomputeCollectionsAndBonuses(items) {
    let clickMult        = 1;
    let sellMult         = 1;
    let upgradeDiscMult  = 1;
    let machineBonuses   = {};
    let dailyMult        = 1;
    let globalMult       = 1;
    let passiveIncomeSum = 0;

    const itemByPrizeId = new Map();
    (items || []).forEach((it) => {
        const prizeId = it.prizeId || it.id;
        itemByPrizeId.set(prizeId, it);
    });

    Object.values(COLLECTIONS || {}).forEach((collection) => {
        const required = collection.requiredPrizeIds || [];
        if (!required.length) return;

        const hasAll = required.every((pid) => {
            const item = itemByPrizeId.get(pid);
            return item && (item.count ?? 0) > 0;
        });
        if (!hasAll) return;

        const bonus = collection.bonus;
        if (!bonus) return;

        const v = bonus.value ?? 0;

        switch (bonus.type) {
            case "clickMultiplier": {
                const mult = v || 1;
                clickMult *= mult;
                break;
            }
            case "sellBonus": {
                sellMult *= 1 + v;
                break;
            }
            case "upgradeDiscount": {
                const factor = Math.max(0, 1 - v);
                upgradeDiscMult *= factor;
                break;
            }
            case "machineWinBonus": {
                if (bonus.machineId) {
                    machineBonuses[bonus.machineId] =
                        (machineBonuses[bonus.machineId] ?? 0) + v;
                }
                break;
            }
            case "dailyRewardMultiplier": {
                const mult = v || 1;
                dailyMult *= mult;
                break;
            }
            case "globalMultiplier": {
                const mult = v || 1;
                globalMult *= mult;
                break;
            }
            case "passiveIncome": {
                passiveIncomeSum += v || 0;
                break;
            }
            default:
                break;
        }
    });

    clickMultiplier           = clickMult * globalMult;
    sellBonusMultiplier       = sellMult * globalMult;
    upgradeDiscountMultiplier = upgradeDiscMult;
    machineWinBonusMap        = machineBonuses;
    dailyRewardMultiplier     = dailyMult * globalMult;
    passiveIncomePerClick     = passiveIncomeSum;
}


function renderCollectionsFromInventory(items) {
    if (!collectionsContainerEl) return;

    const collectionsRoot = collectionsContainerEl;
    collectionsRoot.innerHTML = "";

    const itemByPrizeId = new Map();
    (items || []).forEach((it) => {
        const prizeId = it.prizeId || it.id;
        itemByPrizeId.set(prizeId, it);
    });

    const entries = Object.values(COLLECTIONS || {}).map((col) => {
        const required = col.requiredPrizeIds || [];
        let ownedCount = 0;
        const missingIds = [];

        required.forEach((pid) => {
            const it = itemByPrizeId.get(pid);
            if (it && (it.count ?? 0) > 0) {
                ownedCount++;
            } else {
                missingIds.push(pid);
            }
        });

        const total = required.length || 0;
        const completed = total > 0 && ownedCount === total;
        const progress  = total > 0 ? ownedCount / total : 0;

        return { col, required, ownedCount, total, missingIds, completed, progress };
    });

    // собранные коллекции — вверх
    entries.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? -1 : 1;
        if (b.progress !== a.progress)   return b.progress - a.progress;
        return (a.col.name || "").localeCompare(b.col.name || "");
    });

    const list = document.createElement("div");
    list.className = "collections-list";

    entries.forEach((entry) => {
        const { col, required, ownedCount, total, missingIds, completed } = entry;

        const card = document.createElement("div");
        card.className = "collection-card";
        card.classList.add(completed ? "collection-card--done" : "collection-card--locked");

        const header = document.createElement("div");
        header.className = "collection-card-header";

        const emojiWrap = document.createElement("div");
        emojiWrap.className = "collection-emoji";
        emojiWrap.textContent = col.emoji || "🎯";

        const main = document.createElement("div");
        main.className = "collection-main";

        const nameEl = document.createElement("div");
        nameEl.className = "collection-name";
        nameEl.textContent = col.name || "Коллекция";

        const bonusEl = document.createElement("div");
        bonusEl.className = "collection-bonus";
        bonusEl.textContent = describeCollectionBonus(col.bonus);

        main.appendChild(nameEl);
        main.appendChild(bonusEl);

        const progressEl = document.createElement("div");
        progressEl.className = "collection-progress";
        progressEl.textContent = `${completed ? "✓ " : ""}${ownedCount} / ${total || required.length || 0}`;

        header.appendChild(emojiWrap);
        header.appendChild(main);
        header.appendChild(progressEl);

        card.appendChild(header);

        const bar = document.createElement("div");
        bar.className = "collection-bar";
        const barFill = document.createElement("div");
        barFill.className = "collection-bar-fill";
        barFill.style.width = `${Math.round(entry.progress * 100)}%`;
        bar.appendChild(barFill);
        card.appendChild(bar);

        // призы коллекции
        const prizesRow = document.createElement("div");
        prizesRow.className = "collection-prizes";

        (required || []).forEach((pid) => {
            const prizeCfg = PRIZES[pid] || {};
            const owned = itemByPrizeId.has(pid);

            const prizeEl = document.createElement("div");
            prizeEl.className = "collection-prize";
            if (!owned) prizeEl.classList.add("collection-prize--missing");

            const iconWrap = document.createElement("div");
            iconWrap.className = "collection-prize-icon";

            // используем тот же рендер, что и в инвентаре
            renderPrizeIcon(
                iconWrap,
                pid,
                prizeCfg.emoji || "🎁"
            );

            const name = document.createElement("div");
            name.className = "collection-prize-name";
            name.textContent = prizeCfg.shortName || prizeCfg.name || pid;

            prizeEl.appendChild(iconWrap);
            prizeEl.appendChild(name);

            prizesRow.appendChild(prizeEl);
        });

        card.appendChild(prizesRow);

        list.appendChild(card);
    });

    collectionsRoot.appendChild(list);
}

// ==================== Инвентарь (СТАКИ) ====================

function openInventoryModal(item) {
    if (!inventoryModalEl) return;

    currentInventoryItem = item;

    const prizeId    = item.prizeId || item.id;
    const cfg        = PRIZES[prizeId] || {};
    const rarityKey  = item.rarity || cfg.rarity || "common";
    const rarityMeta = RARITY_META[rarityKey] || { label: rarityKey, color: "#888" };

    const count     = item.count ?? 1;
    const maxGlobal = item.maxCopiesGlobal ?? cfg.maxCopiesGlobal;
    const percent   = (maxGlobal && Number.isFinite(maxGlobal))
        ? Math.min(100, Math.round((count / maxGlobal) * 100))
        : 100;

    const progressLabel = maxGlobal
        ? `${count} / ${maxGlobal}`
        : `${count}`;

    const value = item.value ?? cfg.value ?? 0;

    if (inventoryModalNameEl)   inventoryModalNameEl.textContent   = item.name || cfg.name || prizeId;
    if (inventoryModalRarityEl) {
        inventoryModalRarityEl.textContent = rarityMeta.label;
        inventoryModalRarityEl.style.color = rarityMeta.color;
        inventoryModalRarityEl.classList.toggle("prize-mythical", rarityKey === "mythical");
    }
    if (inventoryModalValueEl)  inventoryModalValueEl.textContent  = `${value} LM`;
    if (inventoryModalProgressFillEl) {
        inventoryModalProgressFillEl.style.width = `${percent}%`;
    }
    if (inventoryModalProgressTextEl) {
        inventoryModalProgressTextEl.textContent = progressLabel;
    }

    if (inventoryModalEmojiEl) {
        renderPrizeIcon(
            inventoryModalEmojiEl,
            prizeId,
            item.emoji || cfg.emoji || "🎁"
        );
    }

    if (invSellBtn10) {
        invSellBtn10.disabled = count < 10;
    }

    inventoryModalEl.classList.remove("hidden");
    inventoryModalEl.classList.add("active");
}

function closeInventoryModal() {
    if (!inventoryModalEl) return;
    inventoryModalEl.classList.remove("active");
    inventoryModalEl.classList.add("hidden");
    currentInventoryItem = null;
    pendingSellAmount    = null;
}

function openSellConfirmModal(amount) {
    if (!sellConfirmModalEl || !sellConfirmTextEl || !currentInventoryItem) return;

    pendingSellAmount = amount;

    const prizeId   = currentInventoryItem.prizeId || currentInventoryItem.id;
    const cfg       = PRIZES[prizeId] || {};
    const totalCnt  = currentInventoryItem.count ?? 1;

    let sellCount;
    if (amount === "all") {
        sellCount = totalCnt;
    } else {
        const n = Number(amount);
        sellCount = Math.min(totalCnt, Number.isFinite(n) && n > 0 ? n : 1);
    }

    const baseValue  = currentInventoryItem.value ?? cfg.value ?? 0;
    const totalValue = baseValue * sellCount;

    const name = currentInventoryItem.name || cfg.name || prizeId;

    sellConfirmTextEl.textContent =
        `🪙 Продать x${sellCount} «${name}» за ${totalValue} LM?`;

    sellConfirmModalEl.classList.remove("hidden");
    sellConfirmModalEl.classList.add("active");
}

function closeSellConfirmModal() {
    if (!sellConfirmModalEl) return;
    sellConfirmModalEl.classList.remove("active");
    sellConfirmModalEl.classList.add("hidden");
    pendingSellAmount = null;
}

function renderInventory(items) {
    if (!inventoryEl) return;

    lastInventoryItems = items;
    inventoryEl.innerHTML = "";

    inventoryCount = items.reduce((sum, it) => sum + (it.count ?? 1), 0);
    const inventoryValue = items.reduce(
        (sum, it) => sum + (it.value ?? PRIZES[it.prizeId || it.id]?.value ?? 0) * (it.count ?? 1), 0
    );
    setText("inventoryTotalValue", formatLM(inventoryValue));
    renderShop();

    if (items.length === 0) {
        inventoryEl.textContent = "Пока пусто. Выбей что-нибудь из автомата 🎰";

        clickMultiplier      = 1;
        totalCollectionValue = 0;

        updateProfileCollectionValue(0, 0);
        renderStatsFromState();

        // пустой список коллекций
        renderCollectionsFromInventory([]);

        if (userRef) {
            updateDoc(userRef, {
                collectionValue:   0,
                collectionCount:   0,
                collectorRankTier: 1,
            }).catch(e => console.error("update empty collection error", e));
        }

        return;
    }


    recomputeCollectionsAndBonuses(items);

    const { totalValue, totalCount } = items.reduce(
        (acc, item) => {
            const cfg   = PRIZES[item.prizeId || item.id] || {};
            const val   = item.value ?? cfg.value ?? 0;
            const count = item.count ?? 1;

            acc.totalValue += val * count;
            acc.totalCount += count;
            return acc;
        },
        { totalValue: 0, totalCount: 0 }
    );

    totalCollectionValue = totalValue;

    renderOpenedCollections(openedCollections, COLLECTIONS, renderPrizeIcon);
    displayActiveBonuses(openedCollections);
    updateProfileCollectionValue(totalValue, totalCount);
    renderStatsFromState();
    renderCollectionsFromInventory(items);

    if (userRef) {
        let collectorRankTier = null;
        try {
            const collectorRank = getCollectorRank({
                totalCollectionValue: totalValue,
                totalPrizesCount:     totalCount,
            });
            collectorRankTier = collectorRank?.tier ?? null;
        } catch (e) {
            console.error("collector rank calc error", e);
        }

        const payload = {
            collectionValue: totalValue,
            collectionCount: totalCount,
        };
        if (collectorRankTier !== null) {
            payload.collectorRankTier = collectorRankTier;
        }

        updateDoc(userRef, payload).catch(err =>
            console.error("update collection stats error", err)
        );
    }

    const groups = new Map();

    items.forEach((item) => {
        const prizeId    = item.prizeId || item.id;
        const cfg        = PRIZES[prizeId] || {};
        const rarityKey  = item.rarity || cfg.rarity || "common";
        const rarityMeta = RARITY_META[rarityKey] || { label: rarityKey, color: "#888" };

        const key = rarityKey;
        if (!groups.has(key)) {
            groups.set(key, { meta: rarityMeta, items: [] });
        }
        groups.get(key).items.push(item);
    });

    const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
        const oa = RARITY_ORDER[a] ?? 999;
        const ob = RARITY_ORDER[b] ?? 999;
        if (oa !== ob) return oa - ob;
        return a.localeCompare(b);
    });

    sortedKeys.forEach((rarityKey) => {
        const group = groups.get(rarityKey);
        if (!group) return;

        const block = document.createElement("div");
        block.className = "inv-rarity-block";

        const title = document.createElement("div");
        title.className = "inv-rarity-title";
        title.textContent = group.meta.label;
        title.style.color = group.meta.color;
        block.appendChild(title);

        const grid = document.createElement("div");
        grid.className = "inventory-grid";

        group.items.forEach((item) => {
            const div = document.createElement("div");
            div.className  = "inv-card";
            div.dataset.id = item.id;

            const prizeId    = item.prizeId || item.id;
            const cfg        = PRIZES[prizeId] || {};
            const count      = item.count ?? 1;
            const maxGlobal  = item.maxCopiesGlobal ?? cfg.maxCopiesGlobal;

            const percent = (maxGlobal && Number.isFinite(maxGlobal))
                ? Math.min(100, Math.round((count / maxGlobal) * 100))
                : 100;

            const progressLabel = maxGlobal
                ? `${count} / ${maxGlobal}`
                : `${count}`;

            const value = item.value ?? cfg.value ?? 0;
            const rarityColor = RARITY_META[item.rarity || cfg.rarity || "common"]?.color || "#888";

            div.innerHTML = `
              <div class="inv-card-icon" style="background:#140f22;"></div>
              <div class="inv-card-badge">×${count}</div>
              <div class="inv-card-bottom">
                <div class="inv-card-name">${item.name || cfg.name || prizeId}</div>
                <div class="inv-card-value">${value} LM</div>
              </div>
            `;

            div.style.borderColor = rarityColor;

            const emojiContainer = div.querySelector(".inv-card-icon");
            renderPrizeIcon(
                emojiContainer,
                prizeId,
                item.emoji || cfg.emoji || "🎁"
            );

            grid.appendChild(div);
        });

        block.appendChild(grid);
        inventoryEl.appendChild(block);
    });
}

function subscribeToInventory(userUid) {
    const invCol = collection(db, "users", userUid, "inventory");

    onSnapshot(invCol, (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        
        // Преобразуем items в inventory object { prizeId: count }
        const inventoryObj = {};
        items.forEach(item => {
            inventoryObj[item.id] = item.count || 0;
        });
        
        // Обновляем коллекции и их бонусы
        updateCollectionsAndBonuses(inventoryObj);
        
        // Отрисовываем инвентарь
        renderInventory(items);
    });
}

// ==================== Подписка на пользователя ====================

function subscribeToUser(userUid) {
    userRef = doc(db, "users", userUid);

    onSnapshot(userRef, (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();

        balance       = Math.round(data.balance ?? 0);
        totalEarned   = data.totalEarned ?? 0;
        upgradeCounts = getUpgradeCounts(data);
        clickPower  = data.clickPower  ?? 1;
        totalClicks = data.totalClicks ?? 0;
        openedCollections = data.openedCollections || [];

        const levelState = calculateLevelState(totalClicks);
        currentLevel     = levelState.level;

        if ((data.level ?? 0) !== levelState.level) {
            updateDoc(userRef, { level: levelState.level }).catch((e) =>
                console.error("update level error", e)
            );
        }

        renderStatsFromState(levelState);

        renderProfileFromUserDoc(
            data,
            levelState.level,
            balance
        );
        
        // Отрисовываем открытые коллекции
        renderOpenedCollections(openedCollections, COLLECTIONS, renderPrizeIcon);

        displayActiveBonuses(openedCollections);
        initProfileLeaderboards(uid, {
            name:
                data.firstName ||
                data.username ||
                data.displayName ||
                "Игрок",
            level:           levelState.level,
            balance:         balance,
            totalEarned:     data.totalEarned     ?? 0,
            collectionValue: data.collectionValue ?? 0,
            collectionCount: data.collectionCount ?? 0,
        });

        initLeaderboardPage(uid);

        const onlineDot = document.getElementById("onlineDot");
        if (onlineDot) onlineDot.classList.remove("hidden");
    });
}

// ==================== Инициализация полей в БД ====================

async function ensureGameFields(userUid, telegramInfo) {
    const ref  = doc(db, "users", userUid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
        await setDoc(ref, {
            telegram_id: telegramInfo?.id ?? null,
            username:    telegramInfo?.username ?? null,
            firstName:   telegramInfo?.first_name ?? "",
            photoUrl:    telegramInfo?.photo_url ?? null,

            createdAt:   serverTimestamp(),
            lastLogin:   serverTimestamp(),

            balance:     0,
            clickPower:  1,
            totalClicks: 0,
            totalEarned: 0,
            totalSpent:  0,
            level:       0,

            collectionValue: 0,
            collectionCount: 0,

            collectorRankTier: 1,
        });
    } else {
        const data  = snap.data();
        const patch = {};

        if (data.balance     === undefined) patch.balance     = 0;
        if (data.clickPower  === undefined) patch.clickPower  = 1;
        if (data.totalClicks === undefined) patch.totalClicks = 0;
        if (data.totalEarned === undefined) patch.totalEarned = 0;
        if (data.totalSpent  === undefined) patch.totalSpent  = 0;
        if (data.level       === undefined) patch.level       = 0;

        if (data.collectionValue === undefined) patch.collectionValue = 0;
        if (data.collectionCount === undefined) patch.collectionCount = 0;

        if (data.collectorRankTier === undefined) patch.collectorRankTier = 1;

        if (telegramInfo) {
            const tPatch = {};

            if (!data.telegram_id && telegramInfo.id) {
                tPatch.telegram_id = telegramInfo.id;
            }
            if ((!data.username || data.username === null) && telegramInfo.username) {
                tPatch.username = telegramInfo.username;
            }
            if ((!data.firstName || data.firstName === "") && telegramInfo.first_name) {
                tPatch.firstName = telegramInfo.first_name;
            }
            if ((!data.photoUrl || data.photoUrl === null) && telegramInfo.photo_url) {
                tPatch.photoUrl = telegramInfo.photo_url;
            }

            Object.assign(patch, tPatch);
        }

        if (Object.keys(patch).length > 0) {
            await updateDoc(ref, patch);
        }

        await updateDoc(ref, { lastLogin: serverTimestamp() });
    }
}

// ==================== Кликер (с буфером) ====================

function handleClick(gain) {
    lastClickTimestamp = Date.now();

    balance     += gain;
    totalEarned += gain;
    totalClicks += 1;
    renderStatsFromState();

    const pulseTarget = bigClickImg || bigClickArea;

    if (pulseTarget) {
        pulseTarget.classList.add("pulsing");
        setTimeout(() => pulseTarget.classList.remove("pulsing"), 80);
    }

    if (IS_MOCK) {
        saveMockState();
        return;
    }

    farmBuffer.balanceDelta     += gain;
    farmBuffer.totalClicksDelta += 1;
    farmBuffer.totalEarnedDelta += gain;

    scheduleFarmBufferFlush();
}

// ==================== Магазин улучшений ====================

const PURCHASE_ERRORS = {
    "no-money": "Недостаточно ЛудоМани 💸",
    "cap":      "Потолок на этом уровне. Накликай следующий!",
};

// Проверяет потолок и деньги, возвращает цену и новые значения полей
function applyPurchase(kind, data) {
    const level  = calculateLevelState(data.totalClicks ?? 0).level;
    const counts = getUpgradeCounts(data);
    const item   = getShopItem(kind, level, counts, upgradeDiscountMultiplier);
    const money  = data.balance ?? 0;

    if (item.bought >= item.cap) throw new Error("cap");
    if (money < item.price) throw new Error("no-money");

    return {
        price: item.price,
        patch: { balance: money - item.price, ...getPurchasePatch(kind, data, counts) },
    };
}

async function buyUpgrade(kind) {
    if (!uid) {
        showToast("Сначала авторизуйся через Telegram");
        return;
    }
    if (purchaseInProgress) return;
    purchaseInProgress = true;

    try {
        let data;
        if (IS_MOCK) {
            const state = getMockState();
            const { price, patch } = applyPurchase(kind, state);
            data = { ...state, ...patch, totalSpent: (state.totalSpent ?? 0) + price };
        } else {
            await flushFarmBuffer("before-purchase");
            data = await runTransaction(db, async (tx) => {
                const snap = await tx.get(userRef);
                if (!snap.exists()) throw new Error("user-not-found");

                const current = snap.data() || {};
                const { price, patch } = applyPurchase(kind, current);
                tx.update(userRef, { ...patch, totalSpent: increment(price) });
                return { ...current, ...patch };
            });
        }

        balance       = Math.round(data.balance);
        clickPower    = data.clickPower ?? 1;
        upgradeCounts = getUpgradeCounts(data);
        if (IS_MOCK) {
            saveMockState(data);
            renderProfileFromUserDoc(data, currentLevel, balance);
        }
        renderStatsFromState();
        renderMachines();
        showToast("Улучшение куплено", "success");
    } catch (e) {
        if (PURCHASE_ERRORS[e.message]) {
            showToast(PURCHASE_ERRORS[e.message], "error");
        } else {
            console.error("purchase error", e);
            showToast("Не удалось купить, попробуй ещё раз", "error");
        }
    } finally {
        purchaseInProgress = false;
    }
}

// ==================== Mock-состояние ====================

function getMockState() {
    const saved = JSON.parse(localStorage.getItem(MOCK_STATE_KEY) || "null");
    return saved || {
        firstName: getMockUser()?.first_name || "Тестер",
        balance: 0, clickPower: 1, totalClicks: 0, totalEarned: 0, totalSpent: 0,
    };
}

function saveMockState(data) {
    const state = data || {
        ...getMockState(), balance, clickPower, totalClicks, totalEarned,
    };
    localStorage.setItem(MOCK_STATE_KEY, JSON.stringify(state));
}

function startMockSession() {
    const data    = getMockState();
    uid           = String(getMockUser()?.id ?? "mock");
    balance       = data.balance;
    clickPower    = data.clickPower;
    totalClicks   = data.totalClicks;
    totalEarned   = data.totalEarned;
    upgradeCounts = getUpgradeCounts(data);

    renderStatsFromState();
    renderProfileFromUserDoc(data, currentLevel, balance);
    renderOpenedCollections([], COLLECTIONS, renderPrizeIcon);
    renderInventory([]);
    renderMachines();
    setAuthScreen(false);
    hideSplash();
}

// ==================== Лоадер и экран входа ====================

function hideSplash() {
    const splash = document.getElementById("splash");
    if (!splash) return;
    splash.classList.add("done");
    setTimeout(() => splash.remove(), 400);
}

function setAuthScreen(visible) {
    authScreenEl?.classList.toggle("hidden", !visible);
}

// ==================== Лиги, уровни, переходы ====================

const leaguesOverlayEl = document.getElementById("leaguesOverlay");
const levelsOverlayEl  = document.getElementById("levelsOverlay");

function openLeagues() {
    renderLeagues(totalEarned);
    leaguesOverlayEl.classList.remove("hidden");
}

function openLevels() {
    const current = renderLevels(currentLevel);
    levelsOverlayEl.classList.remove("hidden");
    current?.scrollIntoView({ block: "nearest" });
}

function onTap(id, handler) {
    document.getElementById(id)?.addEventListener("click", handler);
}

onTap("openLeaguesBtn", openLeagues);
onTap("profilePageLeague", openLeagues);
profileLvlBadgeEls.forEach((badge) => badge.addEventListener("click", openLevels));
onTap("leaguesCloseBtn", () => leaguesOverlayEl.classList.add("hidden"));
onTap("levelsCloseBtn", () => levelsOverlayEl.classList.add("hidden"));
[leaguesOverlayEl, levelsOverlayEl].forEach((overlay) => {
    overlay?.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.classList.add("hidden");
    });
});
onTap("openRatingBtn", () =>
    document.getElementById("profileLeaderboard")?.scrollIntoView({ behavior: "smooth", block: "start" }));
onTap("openShopBtn", () => setActivePage("pageShop"));
onTap("shopBanner", () => setActivePage("pageShop"));
onTap("shopClickBuyBtn", () => buyUpgrade("click"));
onTap("shopSlotsBuyBtn", () => buyUpgrade("slots"));
onTap("shopLuckBuyBtn", () => buyUpgrade("luck"));

// ==================== Весовые шансы призов ====================

function getPrizeWeight(prizeId) {
    const prize = PRIZES[prizeId];
    if (!prize) return 1;

    // Сначала проверяем если приз имеет собственный weight (для NFT)
    if (typeof prize.weight === "number" && prize.weight > 0) {
        const rarityKey  = prize.rarity || "common";
        const rarityMeta = RARITY_META[rarityKey] || { weight: 100 };
        // Итоговый вес = вес приза × вес редкости
        return prize.weight * rarityMeta.weight;
    }

    // Fallback: используем dropWeight если определён
    if (typeof prize.dropWeight === "number" && prize.dropWeight > 0) {
        return prize.dropWeight;
    }

    // Последний fallback: используем вес редкости
    const rarityKey  = prize.rarity || "common";
    const rarityMeta = RARITY_META[rarityKey] || {};
    if (typeof rarityMeta.weight === "number" && rarityMeta.weight > 0) {
        return rarityMeta.weight;
    }

    return 1;
}


function getMachinePrizeChances(machine) {
    if (!machine || !Array.isArray(machine.prizePool)) return [];

    const weights = machine.prizePool.map((id) => getPrizeWeight(id));
    const total   = weights.reduce((sum, w) => sum + w, 0);

    if (!total) return [];

    return machine.prizePool.map((id, idx) => {
        const prize  = PRIZES[id];
        const w      = weights[idx];
        const chance = w / total;

        return {
            id,
            prize,
            weight: w,
            chance,
        };
    });
}

function rollPrizeForMachine(machine) {
    if (!machine || !Array.isArray(machine.prizePool) || machine.prizePool.length === 0) {
        return null;
    }

    const entries = machine.prizePool
        .map((id) => ({
            id,
            weight: getPrizeWeight(id),
        }))
        .filter((e) => e.weight > 0);

    const total = entries.reduce((sum, e) => sum + e.weight, 0);
    if (!total) return randomFrom(machine.prizePool);

    let r = Math.random() * total;
    for (const e of entries) {
        if (r < e.weight) {
            return e.id;
        }
        r -= e.weight;
    }

    return entries[entries.length - 1].id;
}

// ==================== Автоматы ====================

function renderMachines() {
    if (!machinesEl) return;
    machinesEl.innerHTML = "";

    const levelLabels = {
        0: "⭐ Стартовые",
        1: "📈 Улица",
        2: "🎰 Казино",
        3: "💎 VIP",
        5: "🦈 Джекпоты",
        10: "🔮 Кибер-зона",
        13: "🏛️ Хранилище",
        16: "🌑 Чёрный рынок",
        20: "∞ Сингулярность",
    };

    const levelsInUse = [...new Set(MACHINES.map(m => m.minLevel ?? 0))].sort((a, b) => a - b);

    levelsInUse.forEach((level) => {
        const machinesAtLevel = MACHINES.filter(m => (m.minLevel ?? 0) === level);
        if (!machinesAtLevel.length) return;

        const block = document.createElement("div");
        block.className = "machine-level-block";

        const title = document.createElement("div");
        title.className = "machine-level-title";
        title.textContent = levelLabels[level] || `Уровень ${level}`;
        block.appendChild(title);

        const scroll = document.createElement("div");
        scroll.className = "machine-scroll";

        machinesAtLevel.forEach((m) => {
            const g = globalMachineStats[m.id] || {};
            const u = userMachineStats[m.id] || {};

            const userSpins = u.spins || 0;

            const card = document.createElement("div");
            card.className = "machine-card";
            card.dataset.id = m.id;

            const imgSrc = m.image || "src/assets/machine.png";

            const effPct = Math.round(getMachineChance(m) * 100);
            const priceText = formatMoneyShort(m.price || 0);

            card.innerHTML = `
                <div class="machine-preview">
                    <img src="${imgSrc}" alt="${m.name}" style="width:100%; height:100%; object-fit: contain;">
                </div>
                <div class="machine-chance">${effPct}%</div>
                <div class="machine-name">${m.name}</div>
                <div class="machine-price">${priceText} LM</div>
                <div class="machine-stats">${userSpins} игр</div>
            `;

            scroll.appendChild(card);
        });

        block.appendChild(scroll);
        machinesEl.appendChild(block);
    });

    machinesEl.removeEventListener("click", handleMachineCardClick);
    machinesEl.addEventListener("click", handleMachineCardClick);
}

function handleMachineCardClick(e) {
    const card = e.target.closest(".machine-card");
    if (!card) return;
    const id = card.dataset.id;
    if (id) {
        openMachineOverlay(id);
    }
}

function formatMoneyShort(value) {
    if (value < 10000) return value.toString();
    if (value < 1000000) return (value / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    if (value < 1000000000) return (value / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    return (value / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
}

// ==================== Кэш глобальных счётчиков призов ====================

let prizeCountersCache          = {};
let prizeCountersLoaded         = false;
let prizeCountersLoadingPromise = null;

async function ensurePrizeCountersCache() {
    if (IS_MOCK) return;

    if (prizeCountersLoaded) return;

    if (prizeCountersLoadingPromise) {
        return prizeCountersLoadingPromise;
    }

    const colRef = collection(db, "prize_counters");

    prizeCountersLoadingPromise = getDocs(colRef)
        .then((snap) => {
            const map = {};
            snap.forEach((docSnap) => {
                const data = docSnap.data() || {};
                map[docSnap.id] = data.count ?? 0;
            });
            prizeCountersCache  = map;
            prizeCountersLoaded = true;
        })
        .catch((e) => {
            console.error("ensurePrizeCountersCache error", e);
            prizeCountersLoaded = false;
        })
        .finally(() => {
            prizeCountersLoadingPromise = null;
        });

    return prizeCountersLoadingPromise;
}

// ==================== Призы с глобальным лимитом ====================

async function grantPrizeWithGlobalLimit(machine) {
    if (!uid) return { outcome: "error" };

    const pool = Array.isArray(machine.prizePool) ? machine.prizePool.slice() : [];
    if (!pool.length) return { outcome: "no-prize" };

    await ensurePrizeCountersCache();
    const globalUsedMap = prizeCountersCache || {};

    const tried = new Set();

    while (tried.size < pool.length) {
        const candidateId = rollPrizeForMachine(machine);
        if (!candidateId || tried.has(candidateId)) continue;
        tried.add(candidateId);

        const cfg = PRIZES[candidateId];
        if (!cfg) continue;

        const maxGlobal = cfg.maxCopiesGlobal ?? Infinity;

        if (!Number.isFinite(maxGlobal)) {
            try {
                const invDocRef = doc(db, "users", uid, "inventory", cfg.id);
                await setDoc(
                    invDocRef,
                    {
                        prizeId:   cfg.id,
                        name:      cfg.name,
                        emoji:     cfg.emoji,
                        rarity:    cfg.rarity,
                        value:     cfg.value,
                        createdAt: serverTimestamp(),
                        count:     increment(1),
                    },
                    { merge: true }
                );
                return { outcome: "win", prize: cfg };
            } catch (e) {
                console.error("grantPrizeWithGlobalLimit unlimited prize error", e);
                return { outcome: "error" };
            }
        }

        const usedFromCache = globalUsedMap[cfg.id] ?? 0;
        if (usedFromCache >= maxGlobal) {
            continue;
        }

        try {
            const txResult = await runTransaction(db, async (tx) => {
                const counterRef  = doc(db, "prize_counters", candidateId);
                const counterSnap = await tx.get(counterRef);
                const data        = counterSnap.exists() ? counterSnap.data() : {};
                const used        = data.count ?? 0;

                if (Number.isFinite(maxGlobal) && used >= maxGlobal) {
                    return { outcome: "exhausted" };
                }

                const invDocRef = doc(db, "users", uid, "inventory", cfg.id);
                const invSnap   = await tx.get(invDocRef);
                const prevData  = invSnap.exists() ? invSnap.data() : {};
                const prevCount = prevData.count ?? 0;

                tx.set(
                    counterRef,
                    { count: used + 1 },
                    { merge: true }
                );

                tx.set(
                    invDocRef,
                    {
                        prizeId:   cfg.id,
                        name:      cfg.name,
                        emoji:     cfg.emoji,
                        rarity:    cfg.rarity,
                        value:     cfg.value,
                        createdAt: prevData.createdAt || serverTimestamp(),
                        count:     prevCount + 1,
                    },
                    { merge: true }
                );

                return { outcome: "win", prize: cfg };
            });

            if (txResult.outcome === "win" && txResult.prize) {
                if (prizeCountersLoaded) {
                    const prev = globalUsedMap[cfg.id] ?? 0;
                    globalUsedMap[cfg.id] = prev + 1;
                    prizeCountersCache     = globalUsedMap;
                }
                return txResult;
            }

            if (txResult.outcome === "exhausted") {
                continue;
            }

            return { outcome: "error" };
        } catch (e) {
            console.error("grantPrizeWithGlobalLimit tx error", e);

            if (
                e.code === "resource-exhausted" ||
                (typeof e.message === "string" && e.message.includes("Quota exceeded"))
            ) {
                try {
                    const invDocRef = doc(db, "users", uid, "inventory", cfg.id);
                    await setDoc(
                        invDocRef,
                        {
                            prizeId:   cfg.id,
                            name:      cfg.name,
                            emoji:     cfg.emoji,
                            rarity:    cfg.rarity,
                            value:     cfg.value,
                            createdAt: serverTimestamp(),
                            count:     increment(1),
                        },
                        { merge: true }
                    );
                    return { outcome: "win", prize: cfg };
                } catch (e2) {
                    console.error("fallback prize grant error", e2);
                    return { outcome: "error" };
                }
            }

            return { outcome: "error" };
        }
    }

    return { outcome: "no-prize" };
}

// ==================== Логика спина автомата ====================

async function updateCollectionsAndBonuses(inventory) {
    try {
        // Проверяем открыты ли новые коллекции
        const newOpenedCollections = checkAndUnlockCollections(inventory, COLLECTIONS);
        
        // Если есть новые открытые коллекции, сохраняем в Firebase
        if (newOpenedCollections.length !== openedCollections.length) {
            openedCollections = newOpenedCollections;
            
            await updateDoc(userRef, {
                openedCollections: openedCollections,
            }).catch(e => console.error("update collections error", e));
        }
        
        // Применяем бонусы
        const bonuses = applyCollectionBonuses(openedCollections, COLLECTIONS);
        clickMultiplier = bonuses.clickMultiplier;
        sellBonusMultiplier = 1 + (bonuses.sellBonus / 100);
        upgradeDiscountMultiplier = 1 - (bonuses.upgradeDiscount / 100);
        machineWinBonusMap = bonuses.machineWinBonuses || {};
        dailyRewardMultiplier = 1 + (bonuses.passiveIncome / 100);
        passiveIncomePerClick = bonuses.passiveIncome || 0;
    } catch (e) {
        console.error("updateCollectionsAndBonuses error", e);
    }
}

async function spinMachine(machineId) {
    if (!uid || !userRef) {
        showToast(IS_MOCK ? "В mock-режиме автоматы отключены" : "Сначала авторизуйся через Telegram");
        return { outcome: "no-auth" };
    }

    try {
        await flushFarmBuffer("before-spin");
    } catch (e) {
        console.error("flush before spin error", e);
    }

    const machine = MACHINES.find((m) => m.id === machineId);
    if (!machine) return { outcome: "error" };

    if (currentLevel < (machine.minLevel || 0)) {
        showToast(`Этот автомат доступен с ${machine.minLevel}-го уровня`);
        return { outcome: "locked" };
    }

    let newBalance = balance;

    try {
        const txResult = await runTransaction(db, async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists()) {
                throw new Error("user-not-found");
            }

            const data           = snap.data() || {};
            const currentBalance = data.balance ?? 0;
            const price          = machine.price;

            if (currentBalance < price) {
                throw new Error("no-money");
            }

            const updatedBalance = currentBalance - price;

            tx.update(userRef, {
                balance:    updatedBalance,
                totalSpent: increment(price),
            });

            return updatedBalance;
        });

        newBalance = txResult;
    } catch (e) {
        if (e.message === "no-money") {
            showToast("Не хватает ЛудоМани для этой игры 🪙");
            return { outcome: "no-money" };
        }
        if (e.message === "user-not-found") {
            showToast("Профиль не найден, перезайди в игру");
            console.error("spinMachine error: user not found");
            return { outcome: "error" };
        }

        console.error("play: balance tx error", e);
        showToast("Ошибка списания, попробуй ещё раз");
        return { outcome: "error" };
    }

    balance = Math.round(newBalance);
    if (balance < 0) balance = 0;
    renderStatsFromState();


    const roll = Math.random();

    const effectiveChance = getMachineChance(machine);

    const win = roll < effectiveChance;


    try {
        const globalRef   = doc(db, "machine_stats", machineId);
        const userStatRef = doc(db, "users", uid, "machineStats", machineId);

        await Promise.all([
            setDoc(
                globalRef,
                {
                    totalSpins: increment(1),
                    totalWins:  win ? increment(1) : increment(0),
                },
                { merge: true }
            ),
            setDoc(
                userStatRef,
                {
                    spins: increment(1),
                    wins:  win ? increment(1) : increment(0),
                },
                { merge: true }
            ),
        ]);
    } catch (e) {
        console.error("machine stats error", e);
    }

    if (!win) {
        return { outcome: "lose" };
    }

    try {
        const result = await grantPrizeWithGlobalLimit(machine);

        if (result.outcome === "win" && result.prize) {
            return { outcome: "win", prize: result.prize };
        }

        if (result.outcome === "no-prize") {
            showToast("Все призы этого автомата уже разобрали 😢");
            return { outcome: "no-prize" };
        }

        return { outcome: "error" };
    } catch (e) {
        console.error("grantPrizeWithGlobalLimit error", e);
        return { outcome: "error" };
    }
}

// ==================== Стрип призов в оверлее ====================

async function fillMachinePrizeStrip(machineId) {
    if (!machinePrizeStripEl) return;
    machinePrizeStripEl.innerHTML = "";

    const machine = MACHINES.find((m) => m.id === machineId);
    if (!machine) return;

    const entries = getMachinePrizeChances(machine);

    await ensurePrizeCountersCache();
    const globalUsedMap = prizeCountersCache || {};

    entries.forEach(({ id, prize, chance }) => {
        const p = prize || PRIZES[id];
        if (!p) return;

        const rarityKey  = p.rarity || "common";
        const rarityMeta = RARITY_META[rarityKey] || {
            label: rarityKey,
            color: "#888",
        };

        const pct = (chance || 0) * 100;
        let chanceStr;

        if (pct <= 0)      chanceStr = "—";
        else if (pct < 1)  chanceStr = "< 1%";
        else if (pct < 10) chanceStr = `${pct.toFixed(1)}%`;
        else               chanceStr = `${pct.toFixed(0)}%`;

        const used      = globalUsedMap[id] || 0;
        const maxGlobal = p.maxCopiesGlobal ?? 0;

        let globalStr;
        if (maxGlobal && Number.isFinite(maxGlobal)) {
            const remaining = Math.max(0, maxGlobal - used);
            globalStr = `Глобально осталось: ${remaining} / ${maxGlobal}`;
        } else {
            globalStr = "Безлимитный приз";
        }

        const pill = document.createElement("div");
        pill.className = "machine-prize-pill";
        pill.innerHTML = `
            <span class="pill-emoji"></span>
            <div class="pill-text">
              <div class="pill-name">${p.name}</div>
              <div class="pill-meta" style="color:${rarityMeta.color}">
                ${rarityMeta.label} • ${chanceStr}
              </div>
              <div class="pill-meta-secondary">
                ${globalStr}
              </div>
            </div>
            <span class="pill-value">${p.value} LM</span>
        `;

        const pillEmojiEl = pill.querySelector(".pill-emoji");
        renderPrizeIcon(pillEmojiEl, id, p.emoji || "🎁");

        machinePrizeStripEl.appendChild(pill);
    });
}

const SPIN_COOLDOWN_MS = 700;
let lastSpinAt = 0;

// ==================== Оверлей автомата ====================

let currentMachineId   = null;
let machineSpinRunning = false;

function openMachineOverlay(machineId) {
    const machine = MACHINES.find((m) => m.id === machineId);
    if (!machine || !machineOverlayEl) return;

    currentMachineId   = machineId;
    machineSpinRunning = false;

    if (machineResultEl) {
        machineResultEl.classList.add("hidden");
    }
    machineOverlayEl.classList.remove("spinning");

    if (machineTitleEl) machineTitleEl.textContent = machine.name;
    if (machinePriceEl) machinePriceEl.textContent = machine.price;

    // Заполнить кучу призов в витрине
    if (glassPrizePileEl && machine.prizePool) {
        glassPrizePileEl.innerHTML = "";
        const prizeArray = machine.prizePool.concat(machine.prizePool).slice(0, 8);
        let delay = 0;
        prizeArray.forEach((prizeId) => {
            const prize = PRIZES[prizeId];
            if (prize) {
                const div = document.createElement("div");
                div.className = "prize-in-pile";
                div.style.animationDelay = (delay * 0.12) + "s";
                div.innerHTML = `<span style="font-size: 24px;">${prize.emoji || '🎁'}</span>`;
                glassPrizePileEl.appendChild(div);
                delay++;
            }
        });
    }

    // Сбросить позицию каретки
    if (machineCarriageEl) {
        machineCarriageEl.style.left = "14%";
        if (carriageRopeEl) carriageRopeEl.style.height = "40px";
    }

    // Раскрыть клешню
    if (clawJawLeftEl && clawJawRightEl) {
        clawJawLeftEl.classList.remove("grabbing");
        clawJawRightEl.classList.remove("grabbing");
    }

    // Статус готовности
    if (machineStatusEl) machineStatusEl.textContent = "ВСТАВЬ ЖЕТОН";
    if (joystickBallEl) joystickBallEl.classList.remove("busy");

    fillMachinePrizeStrip(machineId);

    machineOverlayEl.classList.remove("hidden");
    machineOverlayEl.classList.add("active");
}

function closeMachineOverlay() {
    if (!machineOverlayEl || machineSpinRunning) return;

    machineOverlayEl.classList.remove("active");
    machineOverlayEl.classList.remove("spinning");
    machineOverlayEl.classList.add("hidden");
    currentMachineId = null;
}

function hideMachineResult() {
    if (machineResultEl) {
        machineResultEl.classList.add("hidden");
    }
}

const LOSE_MESSAGES = [
    "Коготь почесал витрину и ушёл ни с чем.",
    "Игрушка подмигнула и снова спряталась 😏",
    "Почти зацепил… но это был байт от автомата.",
    "Автомат посчитал, что ты ещё не достаточно лудоман 🤡",
    "Коробка уже ехала к выходу… и передумала.",
    "Коготь скользнул, как твой контроль бюджета.",
    "Игрушки шепчут: «Ещё одну монетку…»",
    "Этот ход был тренировочным, следующий — рабочий.",
    "Автомат сделал вид, что лаганул. Но нет.",
    "ЛудоМани минус, опыта плюс — тоже выгода, да?",
];

async function animateClawSequence() {
    // Случайная позиция (0%, 33%, 66%)
    const positions = ["14%", "40%", "66%"];
    const targetPos = positions[Math.floor(Math.random() * positions.length)];

    // Фаза 1: MOVING (0-700ms) - каретка едет
    if (machineCarriageEl && machineStatusEl) {
        machineStatusEl.textContent = "РАБОТАЕТ...";
        if (joystickBallEl) joystickBallEl.classList.add("busy");
        machineCarriageEl.style.left = targetPos;
    }

    // Ждём конца движения каретки
    await new Promise(r => setTimeout(r, 700));

    // Фаза 2: DROPPING (700-1500ms) - трос опускается
    if (carriageRopeEl) {
        carriageRopeEl.style.height = "104px";
    }

    // Ждём опускания
    await new Promise(r => setTimeout(r, 800));

    // Фаза 3: GRABBING (1500-2100ms) - клешня закрывается
    if (clawJawLeftEl && clawJawRightEl) {
        clawJawLeftEl.classList.add("grabbing");
        clawJawRightEl.classList.add("grabbing");
    }

    // Ждём захвата и дрожания
    await new Promise(r => setTimeout(r, 600));

    // Фаза 4: RISING (2100-2800ms) - трос поднимается
    if (carriageRopeEl) {
        carriageRopeEl.style.height = "40px";
    }

    // Ждём поднятия
    await new Promise(r => setTimeout(r, 700));

    // Фаза 5: CARRYING (2800-3500ms) - каретка возвращается
    if (machineCarriageEl) {
        machineCarriageEl.style.left = "14%";
    }

    // Ждём возврата
    await new Promise(r => setTimeout(r, 700));

    // Фаза 6: IDLE - статус готовности
    if (machineStatusEl && joystickBallEl) {
        machineStatusEl.textContent = "ВСТАВЬ ЖЕТОН";
        joystickBallEl.classList.remove("busy");
    }
    if (clawJawLeftEl && clawJawRightEl) {
        clawJawLeftEl.classList.remove("grabbing");
        clawJawRightEl.classList.remove("grabbing");
    }
}

async function handleMachinePlayClick() {
    const now = Date.now();

    if (now - lastSpinAt < SPIN_COOLDOWN_MS) {
        showToast("Автомат ещё перезаряжается… 😅");
        return;
    }

    if (!currentMachineId || !machineOverlayEl || machineSpinRunning) return;

    const machine = MACHINES.find((m) => m.id === currentMachineId);
    if (!machine) return;

    if (currentLevel < (machine.minLevel || 0)) {
        showToast(`Этот автомат доступен с ${machine.minLevel}-го уровня`);
        return;
    }
    if (balance < machine.price) {
        showToast("Не хватает ЛудоМани для этой игры 🪙");
        return;
    }

    lastSpinAt = now;

    machineSpinRunning = true;
    machineOverlayEl.classList.add("spinning");
    machineResultEl?.classList.add("hidden");

    try {
        // Запустить анимацию клешни и игру одновременно
        const [result] = await Promise.all([
            spinMachine(currentMachineId),
            animateClawSequence()
        ]);

        await new Promise((r) => setTimeout(r, 500));

        if (!machineResultEl || !machineResultEmojiEl || !machineResultTextEl) {
            return;
        }

        if (result.outcome === "win" && result.prize) {
            const prizeId = result.prize.prizeId || result.prize.id;
            renderPrizeIcon(
                machineResultEmojiEl,
                prizeId,
                result.prize.emoji || "🎁"
            );

            machineResultTextEl.textContent =
                `Ты вытащил: ${result.prize.name} (+${result.prize.value} LM при продаже)`;
            machineResultEl.classList.remove("hidden");
        } else if (result.outcome === "lose") {
            machineResultEmojiEl.textContent = "😢";
            const msg =
                LOSE_MESSAGES[Math.floor(Math.random() * LOSE_MESSAGES.length)];
            machineResultTextEl.textContent = msg;
            machineResultEl.classList.remove("hidden");
        } else if (result.outcome === "no-prize") {
            machineResultEmojiEl.textContent = "🧩";
            machineResultTextEl.textContent  =
                "Все топовые призы из этого автомата уже разобрали.";
            machineResultEl.classList.remove("hidden");
        }

        updateMachineStatsSummary(currentMachineId);
    } finally {
        machineSpinRunning = false;
    }
}

// ==================== Продажа предмета ====================

let sellInProgress = false;

async function sellItem(item, requestedAmount = 1) {
    if (!userRef || !uid) return;
    if (sellInProgress) return;

    const invDocRef  = doc(db, "users", uid, "inventory", item.id);
    const totalCount = item.count ?? 1;

    let sellCount;
    if (requestedAmount === "all") {
        sellCount = totalCount;
    } else {
        const n = Number(requestedAmount);
        sellCount = Number.isFinite(n) && n > 0 ? n : 1;
        sellCount = Math.min(sellCount, totalCount);
    }

    if (sellCount <= 0) return;

    const prizeId    = item.prizeId || item.id;
    const cfg        = PRIZES[prizeId] || {};
    const baseValue = currentInventoryItem.value ?? cfg.value ?? 0;
    const sellMult  = sellBonusMultiplier || 1;
    const totalValue = Math.round(baseValue * sellCount * sellMult);


    sellInProgress = true;

    try {
        if (sellCount >= totalCount) {
            await deleteDoc(invDocRef);
        } else {
            await updateDoc(invDocRef, {
                count: increment(-sellCount),
            });
        }

        await updateDoc(userRef, {
            balance:     increment(totalValue),
            totalEarned: increment(totalValue),
        });

        balance += totalValue;

        const updatedItems = lastInventoryItems.map((it) => {
            if (it.id !== item.id) return it;
            const newCount = (it.count ?? 1) - sellCount;
            return {
                ...it,
                count: newCount > 0 ? newCount : 0,
            };
        }).filter(it => (it.count ?? 0) > 0);

        lastInventoryItems = updatedItems;
        recomputeCollectionsAndBonuses(updatedItems);
        renderStatsFromState();

        const counterRef = doc(db, "prize_counters", prizeId);

        await runTransaction(db, async (tx) => {
            const snap = await tx.get(counterRef);
            if (!snap.exists()) return;

            const data    = snap.data() || {};
            const current = data.count ?? 0;
            const next    = current > sellCount ? current - sellCount : 0;

            tx.set(
                counterRef,
                { count: next },
                { merge: true }
            );
        });

        if (prizeCountersLoaded && prizeCountersCache) {
            const prev = prizeCountersCache[prizeId] ?? 0;
            prizeCountersCache[prizeId] = Math.max(0, prev - sellCount);
        }
    } catch (e) {
        console.error("sellItem error", e);
        showToast("Не удалось продать предмет, попробуй ещё раз");
    } finally {
        sellInProgress = false;
    }
}

// ==================== Интерактив: события UI ====================

if (bigClickArea) {
    const handleTap = (x, y) => {
        if (!uid) {
            showToast("Сначала авторизуйся через Telegram");
            return;
        }
        const gain = getClickGain();
        spawnClickBubble(x, y, gain);
        bigClickArea.classList.add("bounce");
        setTimeout(() => bigClickArea.classList.remove("bounce"), 300);
        handleClick(gain);
    };

    let isTouchActive = false;

    bigClickArea.addEventListener("touchstart", (e) => {
        isTouchActive = true;
        if (e.changedTouches && e.changedTouches.length) {
            for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                handleTap(t.clientX, t.clientY);
            }
        }
    }, { passive: true });

    bigClickArea.addEventListener("click", (e) => {
        if (isTouchActive) return;
        handleTap(e.clientX, e.clientY);
    });
}

if (inventoryEl) {
    inventoryEl.addEventListener("click", (e) => {
        const card = e.target.closest(".inv-card");
        if (!card) return;

        const id   = card.dataset.id;
        const item = lastInventoryItems.find((it) => it.id === id);
        if (!item) return;

        openInventoryModal(item);
    });
}
function setInventoryTab(tab) {
    const isAll = tab === "all";

    if (inventoryTabAllBtn) {
        inventoryTabAllBtn.classList.toggle("active", isAll);
    }
    if (inventoryTabCollectionsBtn) {
        inventoryTabCollectionsBtn.classList.toggle("active", !isAll);
    }
    if (inventoryAllViewEl) {
        inventoryAllViewEl.classList.toggle("hidden", !isAll);
        inventoryAllViewEl.classList.toggle("active", isAll);
    }
    if (inventoryCollectionsEl) {
        inventoryCollectionsEl.classList.toggle("hidden", isAll);
        inventoryCollectionsEl.classList.toggle("active", !isAll);
    }
}

if (inventoryTabAllBtn) {
    inventoryTabAllBtn.addEventListener("click", () => setInventoryTab("all"));
}
if (inventoryTabCollectionsBtn) {
    inventoryTabCollectionsBtn.addEventListener("click", () => setInventoryTab("collections"));
}

if (slotFreeLink) {
    slotFreeLink.addEventListener("click", () => setActivePage("pageShop"));
}

if (inventoryModalCloseBtn) {
    inventoryModalCloseBtn.addEventListener("click", () => {
        closeInventoryModal();
    });
}
if (inventoryModalEl) {
    inventoryModalEl.addEventListener("click", (e) => {
        if (e.target === inventoryModalEl) {
            closeInventoryModal();
        }
    });
}

if (invSellBtn1) {
    invSellBtn1.addEventListener("click", () => {
        if (!currentInventoryItem) return;
        openSellConfirmModal(1);
    });
}
if (invSellBtn10) {
    invSellBtn10.addEventListener("click", () => {
        if (!currentInventoryItem) return;
        openSellConfirmModal(10);
    });
}
if (invSellBtnAll) {
    invSellBtnAll.addEventListener("click", () => {
        if (!currentInventoryItem) return;
        openSellConfirmModal("all");
    });
}

if (sellConfirmYesBtn) {
    sellConfirmYesBtn.addEventListener("click", async () => {
        if (!currentInventoryItem || pendingSellAmount == null) {
            closeSellConfirmModal();
            return;
        }
        const item  = currentInventoryItem;
        const amount = pendingSellAmount;
        closeSellConfirmModal();
        await sellItem(item, amount);
        closeInventoryModal();
    });
}
if (sellConfirmNoBtn) {
    sellConfirmNoBtn.addEventListener("click", () => {
        closeSellConfirmModal();
    });
}
if (sellConfirmModalEl) {
    sellConfirmModalEl.addEventListener("click", (e) => {
        if (e.target === sellConfirmModalEl) {
            closeSellConfirmModal();
        }
    });
}

if (machineCloseBtn) {
    machineCloseBtn.addEventListener("click", () => {
        closeMachineOverlay();
    });
}
if (machinePlayBtn) {
    machinePlayBtn.addEventListener("click", () => {
        handleMachinePlayClick();
    });
}

if (machinePlayAgainBtn) {
    machinePlayAgainBtn.addEventListener("click", () => {
        hideMachineResult();
        handleMachinePlayClick();
    });
}

if (machineOverlayEl) {
    machineOverlayEl.addEventListener("click", (e) => {
        if (e.target === machineOverlayEl) {
            closeMachineOverlay();
        }
    });
}

// ==================== Авторизация через Telegram ====================

// Пока идёт вход — лоадер; кнопка нужна только в браузере и для повтора после ошибки
function setAuthPending(pending, buttonText) {
    authLoaderEl?.classList.toggle("hidden", !pending);
    if (!loginBtn) return;
    loginBtn.classList.toggle("hidden", pending);
    loginBtn.disabled = pending;
    if (buttonText) loginBtn.innerText = buttonText;
}

// Бесплатный Render после простоя отвечает долго, поэтому таймаут с запасом
const AUTH_TIMEOUT_MS = 90000;

async function loginWithTelegram() {
    if (authInProgress) return;
    authInProgress = true;
    setAuthPending(true);

    const abort   = new AbortController();
    const timeout = setTimeout(() => abort.abort(), AUTH_TIMEOUT_MS);
    let signedIn  = false;

    try {
        if (!isTelegramWebApp()) {
            showToast("Открой игру внутри Telegram Mini App");
            return;
        }

        const initData = window.Telegram.WebApp.initData;
        const res = await fetch(`${API_BASE}/auth/telegram`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ initData }),
            signal: abort.signal,
        });

        if (!res.ok) {
            console.error("telegram auth error", await res.text());
            showToast("Ошибка авторизации через Telegram");
            return;
        }

        const data  = await res.json();
        const token = data.token;
        if (!token) {
            showToast("Не удалось получить токен авторизации");
            return;
        }

        await signInWithCustomToken(auth, token);
        signedIn = true;
    } catch (e) {
        console.error("loginWithTelegram error", e);
        showToast("Ошибка авторизации, попробуй ещё раз");
    } finally {
        clearTimeout(timeout);
        authInProgress = false;
        if (!signedIn) setAuthPending(false, "Повторить вход");
    }
}

if (loginBtn) {
    loginBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (isTelegramWebApp()) {
            loginWithTelegram();
        } else {
            startBrowserAuth();
        }
    });
}

// ==================== Инициализация Firebase-сессии ====================
// Функция для обработки авторизации
async function handleAuthStateChange(user) {
    if (!user) {
        uid = null;
        userRef = null;
        setActivePage("pageFarm");

        setAuthScreen(true);
        hideSplash();

        // РЕШАЕМ: Бот или Браузер?
        if (isTelegramWebApp()) {
            // Мы в Mini App — запускаем тихий вход
            await loginWithTelegram();
        } else {
            setAuthPending(false, "Войти через Telegram");
        }
        return;
    }

    // Сессия не от этого Telegram-аккаунта: выходим до любых чтений и записей
    if (telegramUserId && user.uid !== `tg_${telegramUserId}`) {
        await signOut(auth);
        return;
    }

    // Юзер залогинен
    uid = user.uid;
    userRef = doc(db, "users", uid);
    setAuthScreen(false);
    hideSplash();

    // Профиль из initData дописываем только в документ самого этого пользователя
    const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user || null;
    await ensureGameFields(uid, uid === `tg_${tgUser?.id}` ? tgUser : null);

    subscribeToUser(uid);
    subscribeToInventory(uid);
    subscribeGlobalMachineStats();
    subscribeUserMachineStats(uid);
    renderMachines();
}

// Mock-сессия стартует ниже, после инициализации модуля
if (!IS_MOCK) {
    onAuthStateChanged(auth, handleAuthStateChange);
    // страховка: лоадер не должен висеть вечно
    setTimeout(hideSplash, 8000);
}

// ==================== Флаш буфера при уходе ====================

window.addEventListener("beforeunload", () => {
    flushFarmBuffer("beforeunload");
});

document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
        flushFarmBuffer("hidden");
    }
});

if (window.Telegram?.WebApp) {
    try {
        window.Telegram.WebApp.onEvent("backButtonClicked", () => {
            flushFarmBuffer("tg-back");
        });
    } catch (e) {
        console.error("tg backButton handler error", e);
    }
}

// ==================== Стартовое состояние ====================

setActivePage("pageFarm");
renderStatsFromState();

// ==================== МИНИ-ИГРЫ ФУНКЦИИ ====================

// ============================================================================
// ИСПРАВЛЕННЫЕ ВЕРСИИ ФУНКЦИЙ С ПРАВИЛЬНЫМ РАСЧЁТОМ DELTA
// ============================================================================

async function playCoinflip(bet, side) {
    if (!uid || !userRef) {
        showToast("Сначала авторизуйся через Telegram");
        return { outcome: "no-auth" };
    }

    if (!bet || bet <= 0 || !["heads", "tails"].includes(side)) {
        showToast("Неверные параметры ставки");
        return { outcome: "error" };
    }

    let newBalance = balance;

    try {
        const txResult = await runTransaction(db, async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists()) {
                throw new Error("user-not-found");
            }

            const data = snap.data() || {};
            const currentBalance = data.balance ?? 0;

            if (currentBalance < bet) {
                throw new Error("no-money");
            }

            const updatedBalance = currentBalance - bet;
            tx.update(userRef, {
                balance: updatedBalance,
                totalSpent: increment(bet),
            });

            return updatedBalance;
        });

        newBalance = txResult;
    } catch (e) {
        if (e.message === "no-money") {
            showToast("Недостаточно ЛудоМани для этой ставки 🪙");
            return { outcome: "no-money" };
        }
        if (e.message === "user-not-found") {
            showToast("Профиль не найден");
            return { outcome: "error" };
        }
        console.error("coinflip tx error:", e);
        showToast("Ошибка списания");
        return { outcome: "error" };
    }

    // Генерируем результат
    const result = Math.random() < 0.475 ? "heads" : "tails";
    const win = result === side;
    const payout = win ? bet : 0;
    const delta = win ? bet : 0; // ✅ ИСПРАВЛЕНО: только выигрыш, ставка уже списана

    balance = Math.round(newBalance + delta);
    if (balance < 0) balance = 0;
    renderStatsFromState();

    try {
        await setDoc(
            doc(db, "users", uid, "gamesStats", "coinflip"),
            {
                totalGames: increment(1),
                wins: win ? increment(1) : increment(0),
                totalBet: increment(bet),
                totalEarned: win ? increment(bet) : increment(0),
                lastPlayedAt: serverTimestamp(),
            },
            { merge: true }
        );

        // Обновляем баланс
        await updateDoc(userRef, {
            balance: increment(delta),
            totalEarned: win ? increment(bet) : increment(0),
        });
    } catch (e) {
        console.error("coinflip stats error:", e);
    }

    return {
        outcome: win ? "win" : "lose",
        result,
        payout,
        newBalance: balance,
    };
}

async function playDice(bet, prediction) {
    if (!uid || !userRef) {
        showToast("Сначала авторизуйся через Telegram");
        return { outcome: "no-auth" };
    }

    if (!bet || bet <= 0 || ![1, 2, 3, 4, 5, 6].includes(prediction)) {
        showToast("Неверные параметры");
        return { outcome: "error" };
    }

    let newBalance = balance;

    try {
        const txResult = await runTransaction(db, async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists()) {
                throw new Error("user-not-found");
            }

            const data = snap.data() || {};
            const currentBalance = data.balance ?? 0;

            if (currentBalance < bet) {
                throw new Error("no-money");
            }

            const updatedBalance = currentBalance - bet;
            tx.update(userRef, {
                balance: updatedBalance,
                totalSpent: increment(bet),
            });

            return updatedBalance;
        });

        newBalance = txResult;
    } catch (e) {
        if (e.message === "no-money") {
            showToast("Недостаточно ЛудоМани для этой ставки 🪙");
            return { outcome: "no-money" };
        }
        if (e.message === "user-not-found") {
            showToast("Профиль не найден");
            return { outcome: "error" };
        }
        console.error("dice tx error:", e);
        showToast("Ошибка списания");
        return { outcome: "error" };
    }

    // Генерируем результат кубика
    const roll = Math.floor(Math.random() * 6) + 1;
    const win = roll === prediction;
    const payout = win ? bet * 5 : 0;
    const delta = win ? bet * 5 : 0; // ✅ ИСПРАВЛЕНО: только выигрыш, ставка уже списана

    balance = Math.round(newBalance + delta);
    if (balance < 0) balance = 0;
    renderStatsFromState();

    try {
        await setDoc(
            doc(db, "users", uid, "gamesStats", "dice"),
            {
                totalGames: increment(1),
                wins: win ? increment(1) : increment(0),
                totalBet: increment(bet),
                totalEarned: win ? increment(payout) : increment(0),
                lastPlayedAt: serverTimestamp(),
            },
            { merge: true }
        );

        // Обновляем баланс
        await updateDoc(userRef, {
            balance: increment(delta),
            totalEarned: win ? increment(payout) : increment(0),
        });
    } catch (e) {
        console.error("dice stats error:", e);
    }

    return {
        outcome: win ? "win" : "lose",
        roll,
        prediction,
        payout,
        newBalance: balance,
    };
}
const MINES_MULTIPLIERS = [
    0, 1.00, 1.09, 1.24, 1.42, 1.66,
    1.99, 2.42, 2.99, 3.75, 4.74,
    6.08, 7.90, 10.3, 13.8, 18.5,
    25.2, 34.7, 48.4, 69.3, 102,
    153, 239, 399, 713, 1426,
];

async function playMines(bet, numMines, targetReveals) {
    if (!uid || !userRef) {
        showToast("Сначала авторизуйся через Telegram");
        return { outcome: "no-auth" };
    }

    if (!bet || bet <= 0 || numMines < 1 || numMines > 24 || targetReveals < 0 || targetReveals > 25) {
        showToast("Неверные параметры");
        return { outcome: "error" };
    }

    let newBalance = balance;

    try {
        const txResult = await runTransaction(db, async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists()) {
                throw new Error("user-not-found");
            }

            const data = snap.data() || {};
            const currentBalance = data.balance ?? 0;

            if (currentBalance < bet) {
                throw new Error("no-money");
            }

            const updatedBalance = currentBalance - bet;
            tx.update(userRef, {
                balance: updatedBalance,
                totalSpent: increment(bet),
            });

            return updatedBalance;
        });

        newBalance = txResult;
    } catch (e) {
        if (e.message === "no-money") {
            showToast("Недостаточно ЛудоМани для этой ставки 🪙");
            return { outcome: "no-money" };
        }
        if (e.message === "user-not-found") {
            showToast("Профиль не найден");
            return { outcome: "error" };
        }
        console.error("mines tx error:", e);
        showToast("Ошибка списания");
        return { outcome: "error" };
    }

    const positions = Array.from({ length: 25 }, (_, i) => i);
    for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    const minePositions = positions.slice(0, numMines);

    const safePositions = positions.slice(numMines);
    const revealed = safePositions.slice(0, Math.min(targetReveals, 25 - numMines));

    const hitMine = revealed.some(idx => minePositions.includes(idx));

    const multiplier = MINES_MULTIPLIERS[revealed.length] || 1;
    let delta = 0;
    let outcome = "lose";

    if (!hitMine && revealed.length > 0) {
        delta = Math.floor(bet * multiplier) - bet;
        outcome = "win";
    } else if (hitMine) {
        delta = -bet;
        outcome = "lose";
    }

    balance = Math.round(newBalance + delta);
    if (balance < 0) balance = 0;
    renderStatsFromState();

    try {
        await setDoc(
            doc(db, "users", uid, "gamesStats", "mines"),
            {
                totalGames: increment(1),
                wins: outcome === "win" ? increment(1) : increment(0),
                totalBet: increment(bet),
                totalEarned: outcome === "win" ? increment(delta) : increment(0),
                lastPlayedAt: serverTimestamp(),
            },
            { merge: true }
        );

        await updateDoc(userRef, {
            balance: increment(delta),
            totalEarned: outcome === "win" ? increment(delta) : increment(0),
        });
    } catch (e) {
        console.error("mines stats error:", e);
    }

    return {
        outcome,
        revealed,
        minePositions,
        multiplier,
        payout: delta > 0 ? bet + delta : 0,
        newBalance: balance,
    };
}

// Экспортируем для использования в игровых модулях


// Финализация Mines - зачисление выигрыша
async function finalizeMines(bet, minePositions, revealed) {
    if (!uid || !userRef) {
        return { outcome: "error" };
    }

    // Проверяем попадание на мину
    const hitMine = revealed.some(idx => minePositions.includes(idx));
    
    const MULTIPLIERS = [
        0, 1.00, 1.09, 1.24, 1.42, 1.66,
        1.99, 2.42, 2.99, 3.75, 4.74,
        6.08, 7.90, 10.3, 13.8, 18.5,
        25.2, 34.7, 48.4, 69.3, 102,
        153, 239, 399, 713, 1426,
    ];
    
    const multiplier = MULTIPLIERS[revealed.length] || 1;
    let delta = 0;
    let outcome = "lose";

    if (!hitMine && revealed.length > 0) {
        // Выигрыш: зачисляем выигрыш (ставка уже списана)
        delta = Math.floor(bet * multiplier);
        outcome = "win";
    } else {
        // Потеря: ставка уже списана, delta = 0
        delta = 0;
        outcome = "lose";
    }

    // Обновляем локальный баланс
    balance = Math.round(balance + delta);
    if (balance < 0) balance = 0;
    renderStatsFromState();

    try {
        // Обновляем баланс в Firestore
        await updateDoc(userRef, {
            balance: increment(delta),
            totalEarned: outcome === "win" ? increment(delta) : increment(0),
        });

        // Записываем статистику
        await setDoc(
            doc(db, "users", uid, "gamesStats", "mines"),
            {
                totalGames: increment(1),
                wins: outcome === "win" ? increment(1) : increment(0),
                totalBet: increment(bet),
                totalEarned: outcome === "win" ? increment(delta) : increment(0),
                lastPlayedAt: serverTimestamp(),
            },
            { merge: true }
        );
    } catch (e) {
        console.error("mines finalize error:", e);
    }

    return {
        outcome,
        delta,
        newBalance: balance,
    };
}

window.gamesFunctions = {
    playCoinflip,
    playDice,
    playMines,
    finalizeMines,
};

renderMachines();

// Leaderboard page state
let leaderboardState = {
    currentMetric: "level",
    allUsers: [],
    currentUid: null,
};

function formatNumberForLeaderboard(value) {
    const num = Number(value) || 0;
    if (num < 10000) return `${num}`;
    const units = [
        { v: 1e9, s: "B" },
        { v: 1e6, s: "M" },
        { v: 1e3, s: "K" },
    ];
    for (const u of units) {
        if (num >= u.v) return `${(num / u.v).toFixed(1)}${u.s}`;
    }
    return `${num}`;
}

function getSortedLeaderboard(metric) {
    const sorted = [...leaderboardState.allUsers];
    sorted.sort((a, b) => {
        if (metric === "wealth") {
            return (b.balance || 0) - (a.balance || 0);
        } else if (metric === "collection") {
            if (b.collectionValue !== a.collectionValue) {
                return (b.collectionValue || 0) - (a.collectionValue || 0);
            }
            return (b.collectionCount || 0) - (a.collectionCount || 0);
        } else {
            // level
            if (b.level !== a.level) return (b.level || 0) - (a.level || 0);
            return (b.totalEarned || 0) - (a.totalEarned || 0);
        }
    });
    return sorted;
}

function renderLeaderboard() {
    if (!leaderboardList) return;

    const sorted = getSortedLeaderboard(leaderboardState.currentMetric);
    leaderboardList.innerHTML = "";

    sorted.forEach((user, index) => {
        const row = document.createElement("div");
        row.className = "leaderboard-row";

        if (user.uid === leaderboardState.currentUid) {
            row.classList.add("current");
        }

        let metricValue = "";
        if (leaderboardState.currentMetric === "wealth") {
            metricValue = formatNumberForLeaderboard(user.balance || 0);
        } else if (leaderboardState.currentMetric === "collection") {
            metricValue = formatNumberForLeaderboard(user.collectionValue || 0);
        } else {
            metricValue = `LVL ${user.level || 0}`;
        }

        row.innerHTML = `
            <span class="lb-row-name"></span>
            <span class="lb-row-metric">${metricValue}</span>
            <span class="lb-row-place">#${index + 1}</span>
        `;
        // ник задаёт сам игрок — только textContent
        row.querySelector(".lb-row-name").textContent = user.name || "Игрок";

        leaderboardList.appendChild(row);
    });
}

async function loadLeaderboardData() {
    try {
        const colRef = collection(db, "users");
        const snap = await getDocs(colRef);

        const users = [];
        snap.forEach((docSnap) => {
            const data = docSnap.data() || {};
            users.push({
                uid: docSnap.id,
                name: data.firstName || data.username || data.displayName || "Игрок",
                level: data.level ?? 0,
                balance: data.balance ?? 0,
                totalEarned: data.totalEarned ?? 0,
                collectionValue: data.collectionValue ?? 0,
                collectionCount: data.collectionCount ?? 0,
            });
        });

        leaderboardState.allUsers = users;
        renderLeaderboard();
    } catch (e) {
        console.error("leaderboard load error:", e);
    }
}

function initLeaderboardPage(uid) {
    leaderboardState.currentUid = uid;

    if (leaderboardTabLevelBtn) {
        leaderboardTabLevelBtn.classList.toggle("active", leaderboardState.currentMetric === "level");
        leaderboardTabLevelBtn.addEventListener("click", () => {
            leaderboardState.currentMetric = "level";
            updateLeaderboardTabs();
            renderLeaderboard();
        });
    }

    if (leaderboardTabWealthBtn) {
        leaderboardTabWealthBtn.classList.toggle("active", leaderboardState.currentMetric === "wealth");
        leaderboardTabWealthBtn.addEventListener("click", () => {
            leaderboardState.currentMetric = "wealth";
            updateLeaderboardTabs();
            renderLeaderboard();
        });
    }

    if (leaderboardTabCollectionBtn) {
        leaderboardTabCollectionBtn.classList.toggle("active", leaderboardState.currentMetric === "collection");
        leaderboardTabCollectionBtn.addEventListener("click", () => {
            leaderboardState.currentMetric = "collection";
            updateLeaderboardTabs();
            renderLeaderboard();
        });
    }

    loadLeaderboardData();
}

function updateLeaderboardTabs() {
    if (leaderboardTabLevelBtn) {
        leaderboardTabLevelBtn.classList.toggle("active", leaderboardState.currentMetric === "level");
    }
    if (leaderboardTabWealthBtn) {
        leaderboardTabWealthBtn.classList.toggle("active", leaderboardState.currentMetric === "wealth");
    }
    if (leaderboardTabCollectionBtn) {
        leaderboardTabCollectionBtn.classList.toggle("active", leaderboardState.currentMetric === "collection");
    }
}

// Display active bonuses on farm screen
function displayActiveBonuses(openedCollections) {
    const container = document.getElementById("activeBonusesContainer");
    const list = document.getElementById("activeBonusesList");
    
    if (!container || !list) return;
    
    if (!openedCollections || openedCollections.length === 0) {
        container.style.display = "none";
        return;
    }
    
    const bonuses = applyCollectionBonuses(openedCollections, COLLECTIONS);
    const items = [];
    
    if (bonuses.clickMultiplier > 1) {
        items.push({ icon: "coin", name: "Множитель клика", value: `×${bonuses.clickMultiplier.toFixed(1)}` });
    }
    if (bonuses.globalMultiplier > 1) {
        items.push({ icon: "star", name: "Глобальный множитель", value: `×${bonuses.globalMultiplier.toFixed(1)}` });
    }
    if (bonuses.sellBonus > 0) {
        items.push({ icon: "bag", name: "Бонус продажи", value: `+${bonuses.sellBonus.toFixed(0)}%` });
    }
    if (bonuses.upgradeDiscount > 0) {
        items.push({ icon: "slot", name: "Скидка на улучшения", value: `−${bonuses.upgradeDiscount.toFixed(0)}%` });
    }
    if (bonuses.passiveIncome > 0) {
        items.push({ icon: "wallet", name: "Пассивный доход", value: `+${bonuses.passiveIncome.toFixed(0)} LM` });
    }
    
    list.innerHTML = items.map(item => `
        <div class="bonus-item">
            <span class="bonus-icon"><svg class="icon" aria-hidden="true"><use href="/icons/sprite.svg#${item.icon}"/></svg></span>
            <span class="bonus-name">${item.name}</span>
            <span class="bonus-value">${item.value}</span>
        </div>
    `).join("");
    
    container.style.display = items.length > 0 ? "block" : "none";
}

if (IS_MOCK) startMockSession();
