/**
 * Harmonious Grids - Math Engine
 *
 * Implements the mathematical formula:
 * n = Rc * y + (Rc - 1) * z
 *
 * Where:
 * n  = total baseline steps in active page height
 * Rc = row count (modules)
 * y  = row height multiplier (integer >= 1)
 * z  = gutter multiplier (integer >= 0)
 */

/**
 * Calculates a mathematically harmonized grid layout.
 *
 * @param {Object} params
 * @param {number} params.pageHeight - Page height in points
 * @param {number} params.pageWidth - Page width in points
 * @param {number} params.marginTopTarget - Target top margin in points
 * @param {number} params.marginBottomTarget - Target bottom margin in points
 * @param {number} params.marginLeftTarget - Target left margin in points
 * @param {number} params.marginRightTarget - Target right margin in points
 * @param {number} params.baseline - Baseline grid increment in points (e.g. body text leading)
 * @param {number} params.rowCount - Desired number of modular rows (integer >= 1)
 * @param {number} params.rowGutterMultiplier - Desired row gutter size in baseline units (integer >= 0)
 * @param {number} params.columnCount - Desired number of columns (integer >= 1)
 * @param {number} params.columnGutter - Column gutter width in points
 * @param {string} params.marginAdjustmentType - 'bottom' (adjust bottom only) or 'split' (adjust top and bottom equally)
 * @returns {Object} Harmonized grid results
 */
function calculateGrid(params) {
    // 1. Sanitize inputs and establish default values
    const pageHeight = Math.max(1, parseFloat(params.pageHeight) || 792);
    const pageWidth = Math.max(1, parseFloat(params.pageWidth) || 612);
    const baseline = Math.max(0.1, parseFloat(params.baseline) || 12);
    const rowCount = Math.max(1, parseInt(params.rowCount, 10) || 1);
    const rowGutterMultiplier = Math.max(0, parseInt(params.rowGutterMultiplier, 10) || 0);
    const columnCount = Math.max(1, parseInt(params.columnCount, 10) || 1);
    const columnGutter = Math.max(0, parseFloat(params.columnGutter) || 0);
    const marginAdjustmentType = params.marginAdjustmentType === 'split' ? 'split' : 'bottom';

    const marginTopTarget = Math.max(0, parseFloat(params.marginTopTarget) || 54);
    const marginBottomTarget = Math.max(0, parseFloat(params.marginBottomTarget) || 54);
    const marginLeftTarget = Math.max(0, parseFloat(params.marginLeftTarget) || 54);
    const marginRightTarget = Math.max(0, parseFloat(params.marginRightTarget) || 54);

    // 2. Vertical calculation: Align and solve structural formula
    // H_target_active = pageHeight - marginTopTarget - marginBottomTarget
    const H_target_active = Math.max(0, pageHeight - marginTopTarget - marginBottomTarget);
    
    // n_target = H_target_active / baseline
    const n_target = H_target_active / baseline;

    // We want: n = Rc * y + (Rc - 1) * z
    // Solving for y: y = (n_target - (Rc - 1) * z) / Rc
    const z = rowGutterMultiplier;
    const Rc = rowCount;
    const idealY = Rc > 0 ? (n_target - (Rc - 1) * z) / Rc : 0;
    
    // y must be a whole integer >= 1
    let y = Math.round(idealY);
    if (y < 1) {
        y = 1;
    }

    // Now calculate actual baseline steps (n) and active height (H_active)
    const n = Rc * y + (Rc - 1) * z;
    const H_active = n * baseline;

    // Discrepancy between target active height and mathematically aligned active height
    const discrepancyHeight = H_target_active - H_active;

    // Adjust margins based on selection
    let marginTop = marginTopTarget;
    let marginBottom = marginBottomTarget;

    if (marginAdjustmentType === 'split') {
        // Distribute discrepancy equally between top and bottom margins
        const halfDisc = discrepancyHeight / 2;
        marginTop = Math.max(0, marginTopTarget + halfDisc);
        marginBottom = Math.max(0, marginBottomTarget + halfDisc);
    } else {
        // Keep top margin exact, adjust bottom margin
        marginTop = marginTopTarget;
        marginBottom = Math.max(0, pageHeight - marginTop - H_active);
    }

    // Double-check active height matches pageHeight - marginTop - marginBottom
    // (There can be tiny floating point discrepancies, we round values to 4 decimals for precision)
    const rowHeight = y * baseline;
    const rowGutter = z * baseline;

    // 3. Horizontal calculation: Calculate column grid
    const marginLeft = marginLeftTarget;
    const marginRight = marginRightTarget;
    const H_active_width = Math.max(0, pageWidth - marginLeft - marginRight);
    
    // Column Width formula: W_col = (ActiveWidth - (Cc - 1) * G_c) / Cc
    const columnWidth = columnCount > 1 
        ? Math.max(0, (H_active_width - (columnCount - 1) * columnGutter) / columnCount)
        : H_active_width;

    return {
        pageHeight: parseFloat(pageHeight.toFixed(4)),
        pageWidth: parseFloat(pageWidth.toFixed(4)),
        baseline: parseFloat(baseline.toFixed(4)),
        
        rowCount: Rc,
        rowGutterMultiplier: z,
        rowGutter: parseFloat(rowGutter.toFixed(4)),
        rowHeightMultiplier: y,
        rowHeight: parseFloat(rowHeight.toFixed(4)),
        
        activeHeight: parseFloat(H_active.toFixed(4)),
        baselineSteps: n,
        
        marginTop: parseFloat(marginTop.toFixed(4)),
        marginBottom: parseFloat(marginBottom.toFixed(4)),
        
        columnCount: columnCount,
        columnGutter: parseFloat(columnGutter.toFixed(4)),
        columnWidth: parseFloat(columnWidth.toFixed(4)),
        activeWidth: parseFloat(H_active_width.toFixed(4)),
        marginLeft: parseFloat(marginLeft.toFixed(4)),
        marginRight: parseFloat(marginRight.toFixed(4)),
        
        discrepancyHeight: parseFloat(discrepancyHeight.toFixed(4)),
        marginAdjustmentType: marginAdjustmentType
    };
}

// Export for Node.js and UXP compatibility
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        calculateGrid
    };
}
