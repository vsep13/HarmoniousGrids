/**
 * Harmonious Grids - CLI Math Engine Test Suite
 *
 * Verifies that the mathematical solver works perfectly under various settings.
 */

const { calculateGrid } = require('./math_engine.js');

const TEST_CASES = [
    {
        name: "Standard Letter, 12pt Baseline, 5 Rows, 1x Gutter (Bottom Adjust)",
        params: {
            pageHeight: 792, // 11 in
            pageWidth: 612,  // 8.5 in
            marginTopTarget: 54, // 0.75 in
            marginBottomTarget: 54,
            marginLeftTarget: 54,
            marginRightTarget: 54,
            baseline: 12,
            rowCount: 5,
            rowGutterMultiplier: 1,
            columnCount: 3,
            columnGutter: 18,
            marginAdjustmentType: 'bottom'
        }
    },
    {
        name: "Standard Letter, 12pt Baseline, 5 Rows, 1x Gutter (Split Adjust)",
        params: {
            pageHeight: 792,
            pageWidth: 612,
            marginTopTarget: 54,
            marginBottomTarget: 54,
            marginLeftTarget: 54,
            marginRightTarget: 54,
            baseline: 12,
            rowCount: 5,
            rowGutterMultiplier: 1,
            columnCount: 3,
            columnGutter: 18,
            marginAdjustmentType: 'split'
        }
    },
    {
        name: "A4 Page, 10pt Baseline, 8 Rows, 2x Gutter (Bottom Adjust)",
        params: {
            pageHeight: 841.89, // A4 height in points
            pageWidth: 595.28,  // A4 width in points
            marginTopTarget: 60,
            marginBottomTarget: 60,
            marginLeftTarget: 45,
            marginRightTarget: 45,
            baseline: 10,
            rowCount: 8,
            rowGutterMultiplier: 2,
            columnCount: 4,
            columnGutter: 12,
            marginAdjustmentType: 'bottom'
        }
    },
    {
        name: "A4 Page, 14pt Baseline, 12 Rows, 1x Gutter (Split Adjust)",
        params: {
            pageHeight: 841.89,
            pageWidth: 595.28,
            marginTopTarget: 70,
            marginBottomTarget: 70,
            marginLeftTarget: 50,
            marginRightTarget: 50,
            baseline: 14,
            rowCount: 12,
            rowGutterMultiplier: 1,
            columnCount: 2,
            columnGutter: 20,
            marginAdjustmentType: 'split'
        }
    },
    {
        name: "Edge Case: 1 Row, 0x Gutter",
        params: {
            pageHeight: 792,
            pageWidth: 612,
            marginTopTarget: 54,
            marginBottomTarget: 54,
            marginLeftTarget: 54,
            marginRightTarget: 54,
            baseline: 12,
            rowCount: 1,
            rowGutterMultiplier: 0,
            columnCount: 1,
            columnGutter: 0,
            marginAdjustmentType: 'bottom'
        }
    },
    {
        name: "Extreme Case: High row count (too large to fit target space, should adjust nicely)",
        params: {
            pageHeight: 500,
            pageWidth: 400,
            marginTopTarget: 50,
            marginBottomTarget: 50,
            marginLeftTarget: 50,
            marginRightTarget: 50,
            baseline: 15,
            rowCount: 30, // 30 rows of at least 1x baseline (450pt) + 29 gutters (29*15=435pt) = 885pt total active height. Target active height is 400pt.
            rowGutterMultiplier: 1,
            columnCount: 5,
            columnGutter: 10,
            marginAdjustmentType: 'bottom'
        }
    }
];

function runTests() {
    console.log("================================================================================");
    console.log("            HARMONIOUS GRIDS - MATH SOLVER ENGINE VALIDATION");
    console.log("================================================================================");
    let passedCount = 0;
    let failedCount = 0;

    TEST_CASES.forEach((test, idx) => {
        console.log(`\nTest #${idx + 1}: ${test.name}`);
        console.log("--------------------------------------------------------------------------------");
        
        try {
            const res = calculateGrid(test.params);
            
            // Verification equations
            // 1. Is activeHeight = baselineSteps * baseline?
            const expectedActiveHeight = res.baselineSteps * res.baseline;
            const diffActiveHeight = Math.abs(res.activeHeight - expectedActiveHeight);
            const isBaselineStepsAligned = diffActiveHeight < 0.001;

            // 2. Does the modular grid sum up to activeHeight?
            // H_active = (Rc * H_row) + ((Rc - 1) * Gr)
            const expectedModularSum = (res.rowCount * res.rowHeight) + ((res.rowCount - 1) * res.rowGutter);
            const diffModularSum = Math.abs(res.activeHeight - expectedModularSum);
            const isModularSumAligned = diffModularSum < 0.001;

            // 3. Are margins aligned with total page height?
            // pageHeight = marginTop + activeHeight + marginBottom
            // If the active area overflows the page, this equation won't hold because marginBottom clamps to 0.
            const expectedPageHeight = res.marginTop + res.activeHeight + res.marginBottom;
            const diffPageHeight = Math.abs(res.pageHeight - expectedPageHeight);
            const isPageHeightAligned = (res.activeHeight + res.marginTop > res.pageHeight)
                ? (res.marginBottom === 0)
                : (diffPageHeight < 0.001);

            // 4. If bottom margin adjustment, is top margin exact?
            let isMarginRuleRespected = true;
            if (res.marginAdjustmentType === 'bottom') {
                const diffTopMargin = Math.abs(res.marginTop - test.params.marginTopTarget);
                isMarginRuleRespected = diffTopMargin < 0.001;
            }

            // Output detailed results
            console.log(`  Inputs: `);
            console.log(`    Page Size: ${test.params.pageWidth} x ${test.params.pageHeight} pt`);
            console.log(`    Baseline Grid: ${test.params.baseline} pt`);
            console.log(`    Desired Rows: ${test.params.rowCount} (gutter mult: ${test.params.rowGutterMultiplier}x)`);
            console.log(`    Target Margins: T:${test.params.marginTopTarget}pt, B:${test.params.marginBottomTarget}pt`);
            console.log(`  Outputs:`);
            console.log(`    Active Layout Area: W:${res.activeWidth}pt x H:${res.activeHeight}pt (${res.baselineSteps} baselines)`);
            console.log(`    Row Height: ${res.rowHeight} pt (${res.rowHeightMultiplier}x baseline)`);
            console.log(`    Row Gutter: ${res.rowGutter} pt (${res.rowGutterMultiplier}x baseline)`);
            console.log(`    Actual Margins: T:${res.marginTop}pt, B:${res.marginBottom}pt`);
            console.log(`    Column Grid: Count: ${res.columnCount}, Gutter: ${res.columnGutter}pt, Width: ${res.columnWidth}pt`);
            console.log(`    Discrepancy Height: ${res.discrepancyHeight} pt`);
            console.log(`  Verifications:`);
            console.log(`    [${isBaselineStepsAligned ? "PASS" : "FAIL"}] Active height matches baseline steps (H_active = n * B)`);
            console.log(`    [${isModularSumAligned ? "PASS" : "FAIL"}] Modular rows + gutters sum perfectly to active height`);
            console.log(`    [${isPageHeightAligned ? "PASS" : "FAIL"}] Page height matches sum of active height + margins`);
            console.log(`    [${isMarginRuleRespected ? "PASS" : "FAIL"}] Margin adjustment rule respected`);

            const testPassed = isBaselineStepsAligned && isModularSumAligned && isPageHeightAligned && isMarginRuleRespected;

            if (testPassed) {
                console.log("\n  --> RESULT: SUCCESS ✓");
                passedCount++;
            } else {
                console.log("\n  --> RESULT: FAILED ✗");
                failedCount++;
            }

        } catch (err) {
            console.error("\n  --> RESULT: ERROR ✗");
            console.error(err);
            failedCount++;
        }
    });

    console.log("\n================================================================================");
    console.log("                               SUMMARY");
    console.log("================================================================================");
    console.log(`  Total Tests Run: ${TEST_CASES.length}`);
    console.log(`  Passed: ${passedCount} ✓`);
    console.log(`  Failed: ${failedCount} ✗`);
    console.log("================================================================================");
    
    if (failedCount > 0) {
        process.exit(1);
    } else {
        process.exit(0);
    }
}

runTests();
