// src/shopLogic.js
// Формулы магазина улучшений (MECHANICS §7)

const CLICK_BASE_PRICE = 100;
export const CLICK_STEP = 2;
export const SLOT_STEP = 10;

export const getBaseSlots = (level) => 60 + level * 20;
export const getSlotPurchaseCap = (level) => (level + 1) * 3;
export const getClickPurchaseCap = (level) => 5 + level * 3;
export const getLuckPurchaseCap = (level) => Math.floor(level * 1.5);
export const getLevelLuck = (level) =>
    Math.min(20, level) * 0.25 + Math.max(0, level - 20) * 0.4;

/** Счётчики покупок. У старых игроков нет clickUpgrades — выводим из силы клика. */
export function getUpgradeCounts(data = {}) {
    return {
        click: data.clickUpgrades ?? Math.floor(((data.clickPower ?? 1) - 1) / CLICK_STEP),
        slots: data.slotUpgrades ?? 0,
        luck:  data.luckUpgrades ?? 0,
    };
}

export const getLuck = (level, bought) =>
    Math.round((getLevelLuck(level) + bought * 0.15) * 100) / 100;

export const getSlotsTotal = (level, bought) => getBaseSlots(level) + bought * SLOT_STEP;

/** Состояние одной позиции: куплено, потолок, цена */
export function getShopItem(kind, level, counts, clickDiscount = 1) {
    const bought = counts[kind];
    if (kind === "click") {
        const price = Math.max(1, Math.round(CLICK_BASE_PRICE * Math.pow(1.6, bought) * clickDiscount));
        return { bought, cap: getClickPurchaseCap(level), price };
    }
    if (kind === "slots") {
        return { bought, cap: getSlotPurchaseCap(level), price: 1500 * (bought + 1) };
    }
    return { bought, cap: getLuckPurchaseCap(level), price: 9800 * (bought + 1) };
}

/** Поля пользователя, которые меняет покупка */
export function getPurchasePatch(kind, data, counts) {
    if (kind === "click") {
        return { clickUpgrades: counts.click + 1, clickPower: (data.clickPower ?? 1) + CLICK_STEP };
    }
    if (kind === "slots") return { slotUpgrades: counts.slots + 1 };
    return { luckUpgrades: counts.luck + 1 };
}
