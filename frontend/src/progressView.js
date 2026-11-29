// src/progressView.js — оверлеи лиг и уровней

import { LEAGUES, getLeagueProgress } from "./leagueLogic.js";
import { MACHINES } from "./gameConfig.js";
import {
    getSlotPurchaseCap,
    getBaseSlots,
    getSlotsTotal,
    getLevelLuck,
    getClickPurchaseCap,
    SLOT_STEP,
} from "./shopLogic.js";

const icon = (name) =>
    `<svg class="icon" aria-hidden="true"><use href="/icons/sprite.svg#${name}"/></svg>`;

const num = (v) => Math.round(v).toLocaleString("ru-RU");

export function renderLeagues(totalEarned) {
    const { league, progress, nextLeague } = getLeagueProgress(totalEarned);
    const percent = Math.floor(progress * 100);

    document.getElementById("leagueEmblemTop").style.color = league.color;
    document.getElementById("leagueNameTop").textContent = league.name;
    document.getElementById("leagueProgressFill").style.width = `${percent}%`;
    document.getElementById("leagueProgressPercent").textContent = nextLeague
        ? `${percent}% · до лиги «${nextLeague.name}» ${num(nextLeague.min - totalEarned)} LM`
        : "Максимальная лига";

    document.getElementById("leaguesList").innerHTML = LEAGUES.map((l) => `
        <div class="league-item${l.id === league.id ? " current" : ""}">
            <span class="league-icon" style="color:${l.color}">${icon(totalEarned >= l.min ? "trophy" : "lock")}</span>
            <div class="league-info">
                <div class="league-item-name">${l.name}</div>
                <div class="league-threshold">от ${num(l.min)} LM нафарма</div>
            </div>
        </div>`).join("");
}

/** Рисует уровни 0–20 (или до текущего) и возвращает строку текущего */
export function renderLevels(currentLevel) {
    const last = Math.max(20, currentLevel);
    const rows = [];

    for (let level = 0; level <= last; level++) {
        const isCurrent = level === currentLevel;
        const status = isCurrent ? "Ты здесь" : level < currentLevel ? "Пройден" : "";
        const machines = MACHINES.filter((m) => (m.minLevel ?? 0) === level);
        const slotCap = getSlotPurchaseCap(level);

        rows.push(`
        <div class="level-item${isCurrent ? " current" : ""}${level > currentLevel ? " future" : ""}">
            <div class="level-item-header">
                <span class="level-number">LVL ${level}</span>
                <span class="level-status">${status}</span>
            </div>
            <div class="level-stats">
                <div class="level-stat">Слоты уровня<span class="level-stat-value">${getBaseSlots(level)}</span></div>
                <div class="level-stat">Докупить / потолок<span class="level-stat-value">+${slotCap * SLOT_STEP} / ${getSlotsTotal(level, slotCap)}</span></div>
                <div class="level-stat">Удача уровня<span class="level-stat-value">${+getLevelLuck(level).toFixed(2)}%</span></div>
                <div class="level-stat">Покупок клика<span class="level-stat-value">до ${getClickPurchaseCap(level)}</span></div>
            </div>
            <div class="level-machines">
                ${machines.length ? machines.map((m) => `
                <div class="level-machine">
                    <img src="${m.image}" alt="" loading="lazy">
                    <div>${m.name}</div>
                    <div class="level-machine-meta">${num(m.price)} LM · ${Math.round((m.winChance || 0) * 100)}%</div>
                </div>`).join("") : '<div class="level-machines-empty">Новых автоматов нет</div>'}
            </div>
        </div>`);
    }

    const list = document.getElementById("levelsList");
    list.innerHTML = rows.join("");
    return list.querySelector(".level-item.current");
}
