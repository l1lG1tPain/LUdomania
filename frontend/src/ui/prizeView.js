// ui/prizeView.js
import { getPrizeVisual, PRIZES } from "../gameConfig.js";

/**
 * Создаёт элемент иконки приза с поддержкой анимации для мифических
 */
export function createPrizeIcon(prizeId) {
    const visual = getPrizeVisual(prizeId);
    const prize = PRIZES[prizeId];

    const wrapper = document.createElement("span");
    wrapper.className = "prize-icon";
    
    // Добавить класс для редкости (особенно для мифических)
    if (prize && prize.rarity === "mythical") {
        wrapper.classList.add("prize-mythical");
    }

    if (visual.isNft && visual.src) {
        const img = document.createElement("img");
        img.src = visual.src;
        img.alt = visual.alt;
        img.loading = "lazy";
        img.className = "prize-icon-img prize-icon-img-nft";
        
        // Добавить класс для мифических NFT
        if (prize && prize.rarity === "mythical") {
            img.classList.add("prize-mythical");
        }
        
        wrapper.appendChild(img);
    } else {
        wrapper.textContent = visual.emoji;
        wrapper.classList.add("prize-icon-emoji");
    }

    return wrapper;
}
