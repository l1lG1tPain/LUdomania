// src/profileLogic.js
import {
    getLeagueForLevel,
    getLeagueLabel,
    getLeagueProgress,
} from "./leagueLogic.js";

import {
    getRankForProfile,
    RANKS_BY_LEVEL,
    getWealthRank,
    WEALTH_RANKS,
    getCollectorRank,
    COLLECTOR_RANKS,
    getPlaceFromTier,
} from "./ranksLogic.js";

// =======================
// Вспомогательные функции
// =======================

function formatNumber(num) {
    return Number(num || 0).toLocaleString("ru-RU");
}

// =======================
// Кэш DOM-элементов
// =======================

const domHeader = {
    nameEl: null,
    idEl: null,
    avatarEl: null,
};

const domPage = {
    avatarEl: null,
    nameEl: null,
    akulkaIdEl: null,
    balanceEl: null,
    levelEl: null,
    leagueEl: null,
    leagueFillEl: null,
    leagueTextEl: null,
    totalClicksEl: null,
    clickPowerEl: null,
    totalEarnedEl: null,
    totalSpentEl: null,

    ratingLevelValueEl: null,
    ratingLeagueChipEl: null,
    ratingLevelRankTitleEl: null,
    ratingTotalEarnedEl: null,
    ratingCurrentBalanceEl: null,
    wealthRankChipEl: null,
    ratingCollectionValueEl: null,
    ratingCollectionCountEl: null,
    collectorRankChipEl: null,

    rankingOverallEl: null,
    rankingOverallPlaceEl: null,
    rankingWealthEl: null,
    rankingWealthPlaceEl: null,
    rankingCollectorEl: null,
    rankingCollectorPlaceEl: null,
};

const domCollection = {
    mainEl: null,
    ratingEl: null,
    countEl: null,
    chipEl: null,
    rankingEl: null,
    rankingPlaceEl: null,
};

const domGameStats = {
    myGamesEl: null,
    myWinrateEl: null,
    globalGamesEl: null,
    globalWinsEl: null,
    globalRateHint: null,
};

function ensureHeaderDom() {
    if (!domHeader.nameEl) {
        domHeader.nameEl   = document.getElementById("profileName");
        domHeader.idEl     = document.getElementById("profileId");
        domHeader.avatarEl = document.getElementById("profileAvatar");
    }
}

function ensurePageDom() {
    if (!domPage.avatarEl) {
        domPage.avatarEl         = document.getElementById("profilePageAvatar");
        domPage.nameEl           = document.getElementById("profilePageName");
        domPage.akulkaIdEl       = document.getElementById("profilePageAkulkaId");
        domPage.balanceEl        = document.getElementById("profilePageBalance");
        domPage.levelEl          = document.getElementById("profilePageLevel");
        domPage.leagueEl         = document.getElementById("profilePageLeague");
        domPage.leagueFillEl     = document.getElementById("profileLeagueProgressFill");
        domPage.leagueTextEl     = document.getElementById("profileLeagueProgressText");
        domPage.totalClicksEl    = document.getElementById("profilePageTotalClicks");
        domPage.clickPowerEl     = document.getElementById("profilePageClickPower");
        domPage.totalEarnedEl    = document.getElementById("profilePageTotalEarned");
        domPage.totalSpentEl     = document.getElementById("profilePageTotalSpent");

        domPage.ratingLevelValueEl      = document.getElementById("profileRatingLevelValue");
        domPage.ratingLeagueChipEl      = document.getElementById("profileRatingLeagueChip");
        domPage.ratingLevelRankTitleEl  = document.getElementById("profileRankTitle");
        domPage.ratingTotalEarnedEl     = document.getElementById("profileRatingTotalEarned");
        domPage.ratingCurrentBalanceEl  = document.getElementById("profileRatingCurrentBalance");
        domPage.wealthRankChipEl        = document.getElementById("profileWealthRankChip");
        domPage.ratingCollectionValueEl = document.getElementById("profileRatingCollectionValue");
        domPage.ratingCollectionCountEl = document.getElementById("profileRatingCollectionCount");
        domPage.collectorRankChipEl     = document.getElementById("profileCollectorRankChip");

        domPage.rankingOverallEl        = document.getElementById("profileRankingOverall");
        domPage.rankingOverallPlaceEl   = document.getElementById("profileRankingOverallPlace");
        domPage.rankingWealthEl         = document.getElementById("profileRankingWealth");
        domPage.rankingWealthPlaceEl    = document.getElementById("profileRankingWealthPlace");
        domPage.rankingCollectorEl      = document.getElementById("profileRankingCollector");
        domPage.rankingCollectorPlaceEl = document.getElementById("profileRankingCollectorPlace");
    }
}

function ensureCollectionDom() {
    if (!domCollection.mainEl) {
        domCollection.mainEl        = document.getElementById("profileCollectionValue");
        domCollection.ratingEl      = document.getElementById("profileRatingCollectionValue");
        domCollection.countEl       = document.getElementById("profileRatingCollectionCount");
        domCollection.chipEl        = document.getElementById("profileCollectorRankChip");
        domCollection.rankingEl     = document.getElementById("profileRankingCollector");
        domCollection.rankingPlaceEl= document.getElementById("profileRankingCollectorPlace");
    }
}

function ensureGameStatsDom() {
    if (!domGameStats.myGamesEl) {
        domGameStats.myGamesEl      = document.getElementById("profileMyGames");
        domGameStats.myWinrateEl    = document.getElementById("profileMyWinrate");
        domGameStats.globalGamesEl  = document.getElementById("profileGlobalGames");
        domGameStats.globalWinsEl   = document.getElementById("profileGlobalWins");
        domGameStats.globalRateHint = document.getElementById("profileGlobalWinrateHint");
    }
}

// =======================
// ViewModel профиля
// =======================

export function buildProfileViewModel(userData = {}, level = 0, balance = 0) {
    const name =
        userData.firstName ||
        userData.username ||
        userData.displayName ||
        "Игрок";

    const akulkaId    = userData.akulkaId    || "—";
    const photoUrl    = userData.photoUrl    || null;
    const totalClicks = userData.totalClicks ?? 0;
    const totalEarned = userData.totalEarned ?? 0;
    const totalSpent  = userData.totalSpent  ?? 0;
    const clickPower  = userData.clickPower  ?? 1;

    const league         = getLeagueForLevel(level);
    const leagueLabel    = getLeagueLabel(level);
    const leagueProgress = getLeagueProgress(level);

    return {
        name,
        akulkaId,
        photoUrl,
        level,
        balance,
        totalClicks,
        totalEarned,
        totalSpent,
        clickPower,
        league,
        leagueLabel,
        leagueProgress,
    };
}

// =======================
// Рендер шапки профиля
// =======================

export function renderProfileHeader(viewModel) {
    const { name, akulkaId, photoUrl } = viewModel;

    ensureHeaderDom();
    const { nameEl, idEl, avatarEl } = domHeader;

    if (nameEl) nameEl.textContent = name;
    if (idEl)   idEl.textContent   = `AkulkaID: ${akulkaId}`;

    if (avatarEl) {
        avatarEl.innerHTML = "";
        const img = document.createElement("img");

        if (photoUrl) {
            img.src = photoUrl;
            img.alt = name;
        } else {
            img.alt = "Akulka";
            img.src =
                "https://dummyimage.com/80x80/111/fff.png&text=%F0%9F%A6%88";
        }

        avatarEl.appendChild(img);
    }
}

// =======================
// Рендер страницы профиля
// =======================

export function renderProfilePageBase(viewModel) {
    const {
        name,
        akulkaId,
        photoUrl,
        level,
        balance,
        totalClicks,
        totalEarned,
        totalSpent,
        clickPower,
        league,
        leagueProgress,
    } = viewModel;

    ensurePageDom();
    const d = domPage;

    if (d.avatarEl) {
        d.avatarEl.innerHTML = "";
        const img = document.createElement("img");
        if (photoUrl) {
            img.src = photoUrl;
            img.alt = name;
        } else {
            img.alt = "Akulka";
            img.src =
                "https://dummyimage.com/120x120/111/fff.png&text=%F0%9F%A6%88";
        }
        d.avatarEl.appendChild(img);
    }

    const levelRank = getRankForProfile({ level, totalEarned });
    const { place: levelPlace } = getPlaceFromTier(levelRank.tier, RANKS_BY_LEVEL);

    if (d.nameEl) {
        const tag = levelPlace ? ` #${levelPlace}` : "";
        d.nameEl.textContent = `${name}${tag}`;
    }
    if (d.akulkaIdEl) {
        d.akulkaIdEl.textContent = `AkulkaID: ${akulkaId}`;
    }

    if (d.balanceEl) d.balanceEl.textContent = formatNumber(balance);
    if (d.levelEl)   d.levelEl.textContent   = level;
    if (d.leagueEl && league) {
        d.leagueEl.textContent = `${league.emoji} ${league.name}`;
    }

    const lp       = leagueProgress || getLeagueProgress(level || 0);
    const progress = Math.max(0, Math.min(1, lp.progress ?? 0));
    const percent  = Math.round(progress * 100);

    if (d.leagueFillEl) {
        d.leagueFillEl.style.width = `${percent}%`;
    }
    if (d.leagueTextEl) {
        if (lp.nextLeague) {
            d.leagueTextEl.textContent =
                `До лиги ${lp.nextLeague.emoji} ${lp.nextLeague.name}: ${percent}%`;
        } else {
            d.leagueTextEl.textContent = "Максимальная лига 🎉";
        }
    }

    // Рейтинг по уровню / лиге
    if (d.ratingLevelValueEl) d.ratingLevelValueEl.textContent = level;
    if (d.ratingLeagueChipEl && league) {
        d.ratingLeagueChipEl.textContent = `${league.emoji} ${league.name}`;
    }
    if (d.ratingLevelRankTitleEl && levelRank) {
        d.ratingLevelRankTitleEl.textContent = `${levelRank.emoji} ${levelRank.title}`;
        d.ratingLevelRankTitleEl.title       = levelRank.description;
    }

    // Деньги (богатство)
    if (d.ratingTotalEarnedEl) {
        d.ratingTotalEarnedEl.textContent = formatNumber(totalEarned);
    }
    if (d.ratingCurrentBalanceEl) {
        d.ratingCurrentBalanceEl.textContent = formatNumber(balance);
    }

    const wealthRank = getWealthRank({ totalEarned, balance });
    const { place: wealthPlace } = getPlaceFromTier(wealthRank.tier, WEALTH_RANKS);

    if (d.wealthRankChipEl && wealthRank) {
        d.wealthRankChipEl.textContent = `${wealthRank.emoji} ${wealthRank.title}`;
        d.wealthRankChipEl.title       = wealthRank.description;
    }

    // Блок "Рейтинг игрока" под винрейтом
    if (d.rankingOverallEl && levelRank) {
        d.rankingOverallEl.textContent = `${levelRank.emoji} ${levelRank.title}`;
    }
    if (d.rankingOverallPlaceEl && levelPlace) {
        d.rankingOverallPlaceEl.textContent = `#${levelPlace}`;
    }

    if (d.rankingWealthEl && wealthRank) {
        d.rankingWealthEl.textContent = `${wealthRank.emoji} ${wealthRank.title}`;
    }
    if (d.rankingWealthPlaceEl && wealthPlace) {
        d.rankingWealthPlaceEl.textContent = `#${wealthPlace}`;
    }

    // Базовые статы
    if (d.totalClicksEl) d.totalClicksEl.textContent = formatNumber(totalClicks);
    if (d.clickPowerEl)  d.clickPowerEl.textContent  = clickPower;
    if (d.totalEarnedEl) d.totalEarnedEl.textContent = formatNumber(totalEarned);
    if (d.totalSpentEl)  d.totalSpentEl.textContent  = formatNumber(totalSpent);
}

// =======================
// Коллекция / ачивки
// =======================

export function updateProfileCollectionValue(totalCollectionLM = 0, totalPrizesCount = 0) {
    ensureCollectionDom();
    const d = domCollection;

    const formattedValue = formatNumber(totalCollectionLM);
    const formattedCount = formatNumber(totalPrizesCount);

    if (d.mainEl)   d.mainEl.textContent   = formattedValue;
    if (d.ratingEl) d.ratingEl.textContent = formattedValue;
    if (d.countEl)  d.countEl.textContent  = formattedCount;

    try {
        const collectorRank = getCollectorRank({
            totalCollectionValue: totalCollectionLM,
            totalPrizesCount,
        });
        const { place: collectorPlace } = getPlaceFromTier(
            collectorRank.tier,
            COLLECTOR_RANKS
        );

        if (d.chipEl && collectorRank) {
            d.chipEl.textContent = `${collectorRank.emoji} ${collectorRank.title}`;
            d.chipEl.title       = collectorRank.description;
        }
        if (d.rankingEl && collectorRank) {
            d.rankingEl.textContent = `${collectorRank.emoji} ${collectorRank.title}`;
        }
        if (d.rankingPlaceEl && collectorPlace) {
            d.rankingPlaceEl.textContent = `#${collectorPlace}`;
        }
    } catch (e) {
        console.error("Ошибка расчёта ранга коллекционера", e);
    }
}

// =======================
// Статы по автоматам
// =======================

export function updateProfileGameStats(stats) {
    if (!stats) return;

    const {
        myGames = 0,
        myWins = 0,
        myWinrate = 0,
        globalGames = 0,
        globalWins = 0,
        globalWinrate = 0,
    } = stats;

    ensureGameStatsDom();
    const d = domGameStats;

    if (d.myGamesEl)   d.myGamesEl.textContent   = formatNumber(myGames);
    if (d.myWinrateEl) d.myWinrateEl.textContent = `${myWinrate.toFixed(0)}%`;

    if (d.globalGamesEl) d.globalGamesEl.textContent = formatNumber(globalGames);
    if (d.globalWinsEl)  d.globalWinsEl.textContent  = formatNumber(globalWins);

    if (d.globalRateHint) {
        d.globalRateHint.textContent = `Глобальный винрейт: ${globalWinrate.toFixed(0)}%`;
    }
}

// =======================
// Обёртка для main.js
// =======================

export function renderProfileFromUserDoc(userDocData, level, balance) {
    const vm = buildProfileViewModel(userDocData, level, balance);
    renderProfileHeader(vm);
    renderProfilePageBase(vm);
}

// ============================
// Функции для работы с коллекциями (НОВОЕ)
// ============================

/**
 * Проверяет какие коллекции открыты на основе инвентаря игрока
 * @param {Object} userInventory - объект { prizeId: count, ... }
 * @param {Object} allCollections - объект коллекций из gameConfig
 * @returns {Array<string>} список ID открытых коллекций
 */
export function checkAndUnlockCollections(userInventory = {}, allCollections = {}) {
    const openedCollections = [];

    for (const collectionId in allCollections) {
        const collection = allCollections[collectionId];
        if (!collection || !Array.isArray(collection.requiredPrizeIds)) {
            continue;
        }

        // Проверяем, есть ли все требуемые призы
        const allPrizesPresent = collection.requiredPrizeIds.every(prizeId => {
            return (userInventory[prizeId] || 0) > 0;
        });

        if (allPrizesPresent) {
            openedCollections.push(collectionId);
        }
    }

    return openedCollections;
}

/**
 * Применяет бонусы от открытых коллекций
 * @param {Array<string>} openedCollectionIds - список ID открытых коллекций
 * @param {Object} allCollections - объект коллекций из gameConfig
 * @param {Object} currentStats - текущие параметры игрока (balance, level, luck и т.д.)
 * @returns {Object} объект с применёнными бонусами
 */
export function applyCollectionBonuses(openedCollectionIds = [], allCollections = {}, currentStats = {}) {
    const appliedBonuses = {
        clickMultiplier: 1,
        globalMultiplier: 1,
        machineWinBonuses: {}, // { machineId: percentBonus }
        sellBonus: 0,
        passiveIncome: 0,
        upgradeDiscount: 0,
    };

    if (!Array.isArray(openedCollectionIds)) {
        return appliedBonuses;
    }

    for (const collectionId of openedCollectionIds) {
        const collection = allCollections[collectionId];
        if (!collection || !collection.bonus) {
            continue;
        }

        const bonus = collection.bonus;

        switch (bonus.type) {
            case "clickMultiplier":
                // x1.3 на клик
                if (typeof bonus.value === "number") {
                    appliedBonuses.clickMultiplier *= bonus.value;
                }
                break;

            case "globalMultiplier":
                // x1.5 на все LM
                if (typeof bonus.value === "number") {
                    appliedBonuses.globalMultiplier *= bonus.value;
                }
                break;

            case "machineWinBonus":
                // +12% к шансу выигрыша конкретной машины
                if (bonus.machineId && typeof bonus.percent === "number") {
                    appliedBonuses.machineWinBonuses[bonus.machineId] =
                        (appliedBonuses.machineWinBonuses[bonus.machineId] || 0) + bonus.percent;
                }
                break;

            case "sellBonus":
                // +25% к цене продажи
                if (typeof bonus.percent === "number") {
                    appliedBonuses.sellBonus += bonus.percent;
                }
                break;

            case "passiveIncome":
                // +N LM пассива
                if (typeof bonus.value === "number") {
                    appliedBonuses.passiveIncome += bonus.value;
                }
                break;

            case "upgradeDiscount":
                // -25% к цене апгрейдов
                if (typeof bonus.percent === "number") {
                    appliedBonuses.upgradeDiscount += bonus.percent;
                }
                break;

            default:
                console.warn(`Unknown collection bonus type: ${bonus.type}`);
        }
    }

    return appliedBonuses;
}

/**
 * Рассчитывает итоговую силу клика с учётом бонусов коллекций
 * @param {number} baseClickPower - базовая сила клика
 * @param {Array<string>} openedCollectionIds - открытые коллекции
 * @param {Object} allCollections - объект коллекций
 * @returns {number} итоговая сила клика
 */
export function calculateTotalClickPower(baseClickPower = 2, openedCollectionIds = [], allCollections = {}) {
    const bonuses = applyCollectionBonuses(openedCollectionIds, allCollections);
    return baseClickPower * bonuses.clickMultiplier;
}

/**
 * Рассчитывает итоговый выигрыш с учётом бонусов коллекций
 * @param {number} baseWinAmount - базовый размер выигрыша
 * @param {Array<string>} openedCollectionIds - открытые коллекции
 * @param {Object} allCollections - объект коллекций
 * @returns {number} итоговый размер выигрыша
 */
export function calculateTotalWinAmount(baseWinAmount = 100, openedCollectionIds = [], allCollections = {}) {
    const bonuses = applyCollectionBonuses(openedCollectionIds, allCollections);
    return Math.round(baseWinAmount * bonuses.globalMultiplier);
}

/**
 * Функции для отображения открытых коллекций в профиле
 */

const domOpenedCollections = {
    containerEl: null,
};

export function ensureOpenedCollectionsDom() {
    if (!domOpenedCollections.containerEl) {
        domOpenedCollections.containerEl = document.getElementById("profileOpenedCollectionsContainer");
    }
}

/**
 * Описывает бонус коллекции в человеческом формате
 */
function describeCollectionBonus(bonus) {
    if (!bonus || typeof bonus !== "object") {
        return "Особый бонус коллекции";
    }

    const getPercent = () => {
        if (bonus.percent != null) return bonus.percent;
        if (bonus.value != null) return bonus.value * 100;
        return 0;
    };

    if (bonus.type === "clickMultiplier") {
        const value = bonus.value ?? 1;
        return `✖️ Множитель клика: x${value}`;
    }

    if (bonus.type === "globalMultiplier") {
        const value = bonus.value ?? 1;
        return `🌍 Глобальный множитель: x${value.toFixed(2)}`;
    }

    if (bonus.type === "machineWinBonus") {
        const pct = getPercent();
        return `🎰 +${pct.toFixed(0)}% к шансу выигрыша`;
    }

    if (bonus.type === "sellBonus") {
        const pct = getPercent();
        return `💰 +${pct.toFixed(0)}% к цене продажи`;
    }

    if (bonus.type === "upgradeDiscount") {
        const pct = getPercent();
        return `⚙️ −${pct.toFixed(0)}% к цене апгрейда`;
    }

    if (bonus.type === "passiveIncome") {
        const v = bonus.value ?? 0;
        return `💸 Пассивный доход: +${v} LM за клик`;
    }

    return bonus.description || "Особый бонус коллекции";
}

/**
 * Отрисовывает список открытых коллекций с их бонусами
 */
export function renderOpenedCollections(openedCollectionIds = [], allCollections = {}) {
    ensureOpenedCollectionsDom();
    const container = domOpenedCollections.containerEl;
    
    if (!container) return;
    
    container.innerHTML = "";
    
    if (!Array.isArray(openedCollectionIds) || openedCollectionIds.length === 0) {
        const emptyMsg = document.createElement("div");
        emptyMsg.className = "opened-collections-empty";
        emptyMsg.textContent = "Нет открытых коллекций. Собери все предметы коллекции!";
        container.appendChild(emptyMsg);
        return;
    }
    
    openedCollectionIds.forEach((collectionId) => {
        const collection = allCollections[collectionId];
        if (!collection) return;
        
        const item = document.createElement("div");
        item.className = "opened-collection-item";
        
        const header = document.createElement("div");
        header.className = "opened-collection-header";
        
        const title = document.createElement("div");
        title.className = "opened-collection-title";
        
        const emoji = document.createElement("span");
        emoji.className = "opened-collection-emoji";
        emoji.textContent = collection.emoji || "🎯";
        
        const name = document.createElement("span");
        name.textContent = collection.name || collectionId;
        
        title.appendChild(emoji);
        title.appendChild(name);
        
        const status = document.createElement("div");
        status.style.fontSize = "9px";
        status.style.color = "#4ade80";
        status.style.fontWeight = "bold";
        status.style.textTransform = "uppercase";
        status.style.letterSpacing = "0.5px";
        status.textContent = "✓ Открыта";
        
        header.appendChild(title);
        header.appendChild(status);
        
        item.appendChild(header);
        
        // Описание бонуса
        if (collection.bonus) {
            const bonusText = document.createElement("div");
            bonusText.className = "opened-collection-bonus";
            bonusText.textContent = describeCollectionBonus(collection.bonus);
            item.appendChild(bonusText);
        }
        
        container.appendChild(item);
    });
}


/**
 * Renders active bonuses on the farm screen
 * @param {Array<string>} openedCollectionIds - open collection IDs
 * @param {Object} allCollections - all collections
 */
export function renderActiveBonuses(openedCollectionIds = [], allCollections = {}) {
    const container = document.getElementById("activeBonusesContainer");
    const list = document.getElementById("activeBonusesList");
    
    if (!container || !list) return;
    
    if (!openedCollectionIds || openedCollectionIds.length === 0) {
        container.style.display = "none";
        return;
    }
    
    const bonuses = applyCollectionBonuses(openedCollectionIds, allCollections);
    const items = [];
    
    // Click multiplier
    if (bonuses.clickMultiplier > 1) {
        items.push({
            icon: "✖️",
            name: "Множитель клика",
            value: `×${bonuses.clickMultiplier.toFixed(1)}`
        });
    }
    
    // Global multiplier
    if (bonuses.globalMultiplier > 1) {
        items.push({
            icon: "🌍",
            name: "Глобальный множитель",
            value: `×${bonuses.globalMultiplier.toFixed(1)}`
        });
    }
    
    // Sell bonus
    if (bonuses.sellBonus > 0) {
        items.push({
            icon: "💰",
            name: "Бонус продажи",
            value: `+${bonuses.sellBonus.toFixed(0)}%`
        });
    }
    
    // Upgrade discount
    if (bonuses.upgradeDiscount > 0) {
        items.push({
            icon: "⚙️",
            name: "Скидка на улучшения",
            value: `−${bonuses.upgradeDiscount.toFixed(0)}%`
        });
    }
    
    // Passive income
    if (bonuses.passiveIncome > 0) {
        items.push({
            icon: "💸",
            name: "Пассивный доход",
            value: `+${bonuses.passiveIncome.toFixed(0)} LM`
        });
    }
    
    // Render items
    list.innerHTML = items.map(item => `
        <div class="bonus-item">
            <span class="bonus-icon">${item.icon}</span>
            <span class="bonus-name">${item.name}</span>
            <span class="bonus-value">${item.value}</span>
        </div>
    `).join("");
    
    container.style.display = items.length > 0 ? "block" : "none";
}
