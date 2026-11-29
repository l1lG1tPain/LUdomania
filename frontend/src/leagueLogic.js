// src/leagueLogic.js
// Лиги по MECHANICS §11: порог зависит только от нафармленных LM (totalEarned)

export const LEAGUES = [
    { id: "wood",     name: "Дерево",  min: 0,        color: "#b98a5a" },
    { id: "bronze",   name: "Бронза",  min: 1000,     color: "#d9894a" },
    { id: "silver",   name: "Серебро", min: 5000,     color: "#cfd8e3" },
    { id: "gold",     name: "Золото",  min: 25000,    color: "#ffc83d" },
    { id: "platinum", name: "Платина", min: 120000,   color: "#8fe3e0" },
    { id: "sapphire", name: "Сапфир",  min: 400000,   color: "#4f8dff" },
    { id: "ruby",     name: "Рубин",   min: 1200000,  color: "#ff4d6d" },
    { id: "cyber",    name: "Кибер",   min: 4000000,  color: "#77fb46" },
    { id: "absolute", name: "Абсолют", min: 15000000, color: "#fc47fd" },
    { id: "legend",   name: "Легенда", min: 60000000, color: "#fff2a8" },
];

export function getLeague(totalEarned = 0) {
    let result = LEAGUES[0];
    for (const league of LEAGUES) {
        if (totalEarned >= league.min) result = league;
    }
    return result;
}

/** Прогресс до следующей лиги (0..1) */
export function getLeagueProgress(totalEarned = 0) {
    const league = getLeague(totalEarned);
    const nextLeague = LEAGUES[LEAGUES.indexOf(league) + 1] || null;
    if (!nextLeague) return { league, progress: 1, nextLeague };

    const progress = (totalEarned - league.min) / (nextLeague.min - league.min);
    return { league, progress: Math.max(0, Math.min(1, progress)), nextLeague };
}
