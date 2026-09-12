// Comprehensive Unit Tests for Ludomania Game Logic
// Tests for: probability functions, collection logic, bonus applications

import {
    checkAndUnlockCollections,
    applyCollectionBonuses,
    calculateTotalClickPower,
    calculateTotalWinAmount,
} from "./profileLogic.js";

import { PRIZES, COLLECTIONS, RARITY_META, MACHINES } from "./gameConfig.js";

// Test utilities
let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
    if (!condition) {
        testsFailed++;
        console.error(`❌ FAILED: ${message}`);
        throw new Error(`Assertion failed: ${message}`);
    } else {
        testsPassed++;
        console.log(`✅ PASSED: ${message}`);
    }
}

function testGroup(name) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🧪 ${name}`);
    console.log('='.repeat(60));
}

// ======================== TESTS ========================

// Test 1: Collection Unlock Logic
testGroup("Collection Unlock Logic");

{
    // Test: Empty inventory - no collections unlocked
    const result = checkAndUnlockCollections({}, COLLECTIONS);
    assert(Array.isArray(result), "Should return an array");
    assert(result.length === 0, "Empty inventory should unlock no collections");
}

{
    // Test: Partial inventory - collection not unlocked
    const partial = {
        "nft_shark_001": 1,
        "nft_shark_002": 1,
    };
    const result = checkAndUnlockCollections(partial, COLLECTIONS);
    assert(result.length === 0, "Partial shark pack should not unlock collection");
}

{
    // Test: Complete shark pack - collection unlocked
    const complete = {};
    const sharkPack = COLLECTIONS.nft_shark_pack;
    if (sharkPack && sharkPack.requiredPrizeIds) {
        sharkPack.requiredPrizeIds.forEach(id => {
            complete[id] = 1;
        });
        const result = checkAndUnlockCollections(complete, COLLECTIONS);
        assert(result.includes("nft_shark_pack"), "Complete shark pack should unlock collection");
    }
}

{
    // Test: Multiple collections - both unlocked
    const multi = {};
    [COLLECTIONS.nft_shark_pack, COLLECTIONS.nft_ebla_pack].forEach(col => {
        if (col && col.requiredPrizeIds) {
            col.requiredPrizeIds.forEach(id => {
                multi[id] = 1;
            });
        }
    });
    const result = checkAndUnlockCollections(multi, COLLECTIONS);
    assert(result.length >= 2, "Complete inventory should unlock multiple collections");
}

// Test 2: Bonus Application
testGroup("Bonus Application");

{
    // Test: No collections - base bonuses
    const bonuses = applyCollectionBonuses([], COLLECTIONS);
    assert(bonuses.clickMultiplier === 1, "No collections = 1x click multiplier");
    assert(bonuses.globalMultiplier === 1, "No collections = 1x global multiplier");
}

{
    // Test: Shark pack bonuses
    const bonuses = applyCollectionBonuses(["nft_shark_pack"], COLLECTIONS);
    const sharkPack = COLLECTIONS.nft_shark_pack;
    if (sharkPack && sharkPack.bonus) {
        if (sharkPack.bonus.type === "globalMultiplier") {
            assert(bonuses.globalMultiplier >= 1.4, "Shark pack should give x1.4+ global");
        }
    }
}

{
    // Test: Multiple collections - bonuses stack
    const bonuses = applyCollectionBonuses(["nft_shark_pack", "nft_ebla_pack"], COLLECTIONS);
    assert(bonuses.globalMultiplier > 1.5, "Two collections should stack multipliers");
}

{
    // Test: Machine win bonus
    const bonuses = applyCollectionBonuses(["nft_shark_pack"], COLLECTIONS);
    const sharkPack = COLLECTIONS.nft_shark_pack;
    if (sharkPack && sharkPack.bonus && sharkPack.bonus.machineId) {
        const machineId = sharkPack.bonus.machineId;
        assert(
            typeof bonuses.machineWinBonuses === "object",
            "Should have machineWinBonuses object"
        );
    }
}

// Test 3: Click Power Calculation
testGroup("Click Power Calculation");

{
    // Test: Base click power with no bonuses
    const power = calculateTotalClickPower(10, [], COLLECTIONS);
    assert(power === 10, "No bonuses should return base power");
}

{
    // Test: Click power with collection multiplier
    const power = calculateTotalClickPower(10, ["nft_shark_pack"], COLLECTIONS);
    const sharkPack = COLLECTIONS.nft_shark_pack;
    if (sharkPack && sharkPack.bonus && sharkPack.bonus.type === "globalMultiplier") {
        assert(power > 10, "Collection should increase click power");
    }
}

{
    // Test: Click power with multiple collections
    const power = calculateTotalClickPower(10, ["nft_shark_pack", "nft_ebla_pack"], COLLECTIONS);
    assert(power > 10, "Multiple collections should compound multipliers");
}

// Test 4: Win Amount Calculation
testGroup("Win Amount Calculation");

{
    // Test: Base win with no bonuses
    const win = calculateTotalWinAmount(100, [], COLLECTIONS);
    assert(win === 100, "No bonuses should return base amount");
}

{
    // Test: Win amount with collection multiplier
    const win = calculateTotalWinAmount(100, ["nft_shark_pack"], COLLECTIONS);
    assert(win >= 100, "Collection should not decrease winnings");
    assert(win === Math.round(100 * 1.4), "Should apply shark pack x1.4");
}

{
    // Test: Win amount rounding
    const win = calculateTotalWinAmount(99.6, ["nft_shark_pack"], COLLECTIONS);
    assert(Number.isInteger(win), "Win amount should always be integer");
}

// Test 5: Prize Weight Logic
testGroup("Prize Weight Logic");

{
    // Test: Common prize weight
    const commonPrize = Object.values(PRIZES).find(p => p.rarity === "common");
    if (commonPrize) {
        const rarityMeta = RARITY_META[commonPrize.rarity];
        assert(rarityMeta && rarityMeta.weight > 0, "Common rarity should have positive weight");
    }
}

{
    // Test: Mythical prize weight
    const mythicalPrize = Object.values(PRIZES).find(p => p.rarity === "mythical");
    if (mythicalPrize) {
        const rarityMeta = RARITY_META.mythical;
        assert(rarityMeta && rarityMeta.weight < RARITY_META.common.weight,
            "Mythical should have lower weight than common");
    }
}

{
    // Test: NFT prize weight
    const nftPrize = Object.values(PRIZES).find(p => p.type === "nft" && p.weight);
    if (nftPrize) {
        assert(typeof nftPrize.weight === "number", "NFT should have numeric weight");
        assert(nftPrize.weight > 0, "NFT weight should be positive");
    }
}

// Test 6: Edge Cases
testGroup("Edge Cases");

{
    // Test: Null/undefined collections
    const result = checkAndUnlockCollections({}, null);
    assert(Array.isArray(result), "Should handle null collections gracefully");
}

{
    // Test: Invalid collection IDs
    const result = checkAndUnlockCollections({}, COLLECTIONS);
    assert(!result.includes("invalid_id"), "Should not include invalid collections");
}

{
    // Test: Zero count items
    const zero = { "nft_shark_001": 0 };
    const result = checkAndUnlockCollections(zero, COLLECTIONS);
    assert(result.length === 0, "Zero count should not unlock collection");
}

{
    // Test: Large multipliers don't break
    const power = calculateTotalClickPower(1, ["nft_shark_pack", "nft_ebla_pack"], COLLECTIONS);
    assert(Number.isFinite(power), "Large multipliers should stay finite");
    assert(power > 0, "Power should remain positive");
}

// ======================== SUMMARY ========================

console.log(`\n${'='.repeat(60)}`);
console.log("📊 TEST SUMMARY");
console.log('='.repeat(60));
console.log(`✅ Passed: ${testsPassed}`);
console.log(`❌ Failed: ${testsFailed}`);
console.log(`📈 Total:  ${testsPassed + testsFailed}`);
console.log(`⚡ Success Rate: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`);

if (testsFailed === 0) {
    console.log("\n🎉 ALL TESTS PASSED! 🎉");
} else {
    console.log(`\n⚠️  ${testsFailed} test(s) failed`);
}

export { testsPassed, testsFailed };
