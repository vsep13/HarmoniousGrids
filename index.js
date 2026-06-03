/**
 * Harmonious Grids - Main UXP Controller
 */

// Import mathematics solver module
const { calculateGrid } = require('./math_engine.js');

// Standard Document Page Sizes (in points/pixels)
const DOCUMENT_SIZE_PRESETS = {
    letter: { width: 612, height: 792, mt: 54, mb: 54, ml: 54, mr: 54 },
    a4: { width: 595.28, height: 841.89, mt: 60, mb: 60, ml: 45, mr: 45 },
    a5: { width: 419.53, height: 595.28, mt: 45, mb: 45, ml: 36, mr: 36 },
    magazine: { width: 623.62, height: 793.7, mt: 56.69, mb: 56.69, ml: 56.69, mr: 56.69 }, // 220x280mm
    screen_1920: { width: 1920, height: 1080, mt: 80, mb: 80, ml: 80, mr: 80 }
};

// Initial Default Presets
const DEFAULT_PRESETS = {
    "letter-5x3": {
        name: "Letter 5x3 Grid (12pt leading)",
        pageWidth: 612,
        pageHeight: 792,
        marginTopTarget: 54,
        marginBottomTarget: 54,
        marginLeftTarget: 54,
        marginRightTarget: 54,
        baseline: 12,
        rowCount: 5,
        rowGutterMultiplier: 1,
        columnCount: 3,
        columnGutter: 18,
        marginAdjustmentType: "bottom"
    },
    "a4-8x4": {
        name: "A4 8x4 Grid (10pt leading)",
        pageWidth: 595.28,
        pageHeight: 841.89,
        marginTopTarget: 60,
        marginBottomTarget: 60,
        marginLeftTarget: 45,
        marginRightTarget: 45,
        baseline: 10,
        rowCount: 8,
        rowGutterMultiplier: 2,
        columnCount: 4,
        columnGutter: 12,
        marginAdjustmentType: "bottom"
    },
    "novel-12x2": {
        name: "Novel 12x2 Layout (14pt leading)",
        pageWidth: 432,
        pageHeight: 648,
        marginTopTarget: 54,
        marginBottomTarget: 54,
        marginLeftTarget: 54,
        marginRightTarget: 54,
        baseline: 14,
        rowCount: 12,
        rowGutterMultiplier: 1,
        columnCount: 2,
        columnGutter: 16,
        marginAdjustmentType: "split"
    },
    "screen-1920": {
        name: "Screen 1920x1080 (16px base, 8 columns)",
        pageWidth: 1920,
        pageHeight: 1080,
        marginTopTarget: 80,
        marginBottomTarget: 80,
        marginLeftTarget: 80,
        marginRightTarget: 80,
        baseline: 16,
        rowCount: 6,
        rowGutterMultiplier: 1,
        columnCount: 8,
        columnGutter: 16,
        marginAdjustmentType: "split"
    }
};

let customPresets = {};

// Initialize application on launch
document.addEventListener("DOMContentLoaded", () => {
    loadPresets();
    setupEventListeners();
    updateAndRecalculate();
});

// Load saved presets from localStorage
function loadPresets() {
    try {
        const saved = localStorage.getItem("harmonious_grid_presets");
        if (saved) {
            customPresets = JSON.parse(saved);
        } else {
            customPresets = Object.assign({}, DEFAULT_PRESETS);
            localStorage.setItem("harmonious_grid_presets", JSON.stringify(customPresets));
        }
    } catch (e) {
        console.warn("localStorage not available, using memory defaults", e);
        customPresets = Object.assign({}, DEFAULT_PRESETS);
    }
    populatePresetDropdown();
}

// Populate the preset dropdown list safely without innerHTML
// Populate the preset dropdown menu using native Spectrum components
function populatePresetDropdown() {
    const menu = document.getElementById("preset-menu");
    if (!menu) return;
    menu.replaceChildren();

    // Dynamic preset options
    Object.keys(customPresets).forEach(key => {
        const item = document.createElement("sp-menu-item");
        item.setAttribute("value", key);
        item.textContent = customPresets[key].name;
        menu.appendChild(item);
    });
}

// Binds panel event listeners
function setupEventListeners() {
    // Inputs triggering real-time recalculations and redrawing
    const inputIds = [
        "input-page-width", "input-page-height", "input-baseline",
        "input-margin-top", "input-margin-bottom", "input-margin-left", "input-margin-right",
        "select-adjustment-type", "input-column-count", "input-column-gutter",
        "input-row-count", "input-row-gutter-mult"
    ];

    inputIds.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener("input", updateAndRecalculate);
            element.addEventListener("change", updateAndRecalculate);
        }
    });

    // Preset selection change listener
    document.getElementById("preset-select").addEventListener("change", (e) => {
        const presetKey = e.target.value;
        if (customPresets[presetKey]) {
            applyPresetValues(customPresets[presetKey]);
        }
    });

    // Save Preset button click
    document.getElementById("btn-save-preset").addEventListener("click", saveCurrentAsPreset);

    // Delete Preset button click
    document.getElementById("btn-delete-preset").addEventListener("click", deleteSelectedPreset);

    // Quick Document size preset change listener
    document.getElementById("quick-doc-preset").addEventListener("change", (e) => {
        const docKey = e.target.value;
        if (DOCUMENT_SIZE_PRESETS[docKey]) {
            const size = DOCUMENT_SIZE_PRESETS[docKey];
            document.getElementById("input-page-width").value = size.width;
            document.getElementById("input-page-height").value = size.height;
            document.getElementById("input-margin-top").value = size.mt;
            document.getElementById("input-margin-bottom").value = size.mb;
            document.getElementById("input-margin-left").value = size.ml;
            document.getElementById("input-margin-right").value = size.mr;
            updateAndRecalculate();
        }
    });

    // UXP/InDesign Integrations Trigger Buttons
    document.getElementById("btn-sync-doc").addEventListener("click", captureDocumentGeometry);
    document.getElementById("btn-generate").addEventListener("click", generateGridInDocument);
    document.getElementById("btn-clear-guides").addEventListener("click", clearGuidesFromDocument);

    // Listen for host theme preference changes and automatically update UI canvas rendering
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', updateAndRecalculate);
    }
}

// Apply selected preset values to UI inputs
function applyPresetValues(preset) {
    document.getElementById("input-page-width").value = preset.pageWidth;
    document.getElementById("input-page-height").value = preset.pageHeight;
    document.getElementById("input-margin-top").value = preset.marginTopTarget;
    document.getElementById("input-margin-bottom").value = preset.marginBottomTarget;
    document.getElementById("input-margin-left").value = preset.marginLeftTarget;
    document.getElementById("input-margin-right").value = preset.marginRightTarget;
    document.getElementById("input-baseline").value = preset.baseline;
    document.getElementById("input-row-count").value = preset.rowCount;
    document.getElementById("input-row-gutter-mult").value = preset.rowGutterMultiplier;
    document.getElementById("input-column-count").value = preset.columnCount;
    document.getElementById("input-column-gutter").value = preset.columnGutter;
    document.getElementById("select-adjustment-type").value = preset.marginAdjustmentType;

    updateAndRecalculate();
}

// Save current input specs as a new preset
function saveCurrentAsPreset() {
    const nameInput = document.getElementById("preset-name-input");
    const name = nameInput.value.trim();

    if (!name) {
        showStatus("Please enter a name for the new preset.", "error");
        return;
    }

    // Validate and sanitize preset names to prevent path traversal or malformed key structures
    const validNamePattern = /^[a-zA-Z0-9_\-\s]+$/;
    if (!validNamePattern.test(name)) {
        showStatus("Invalid name. Use alphanumeric characters, spaces, hyphens, or underscores.", "error");
        return;
    }

    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    
    customPresets[key] = {
        name: name,
        pageWidth: parseFloat(document.getElementById("input-page-width").value),
        pageHeight: parseFloat(document.getElementById("input-page-height").value),
        marginTopTarget: parseFloat(document.getElementById("input-margin-top").value),
        marginBottomTarget: parseFloat(document.getElementById("input-margin-bottom").value),
        marginLeftTarget: parseFloat(document.getElementById("input-margin-left").value),
        marginRightTarget: parseFloat(document.getElementById("input-margin-right").value),
        baseline: parseFloat(document.getElementById("input-baseline").value),
        rowCount: parseInt(document.getElementById("input-row-count").value, 10),
        rowGutterMultiplier: parseInt(document.getElementById("input-row-gutter-mult").value, 10),
        columnCount: parseInt(document.getElementById("input-column-count").value, 10),
        columnGutter: parseFloat(document.getElementById("input-column-gutter").value),
        marginAdjustmentType: document.getElementById("select-adjustment-type").value
    };

    try {
        localStorage.setItem("harmonious_grid_presets", JSON.stringify(customPresets));
        populatePresetDropdown();
        document.getElementById("preset-select").value = key;
        nameInput.value = "";
        showStatus(`Preset "${name}" saved!`, "success");
    } catch (e) {
        showStatus("Failed to save preset locally.", "error");
    }
}

// Delete currently selected preset
function deleteSelectedPreset() {
    const select = document.getElementById("preset-select");
    const selectedKey = select.value;

    if (!selectedKey) {
        showStatus("Select a preset first to delete it.", "error");
        return;
    }

    if (DEFAULT_PRESETS[selectedKey]) {
        showStatus("Cannot delete default factory presets.", "error");
        return;
    }

    delete customPresets[selectedKey];

    try {
        localStorage.setItem("harmonious_grid_presets", JSON.stringify(customPresets));
        populatePresetDropdown();
        showStatus("Preset deleted.", "success");
    } catch (e) {
        showStatus("Failed to delete preset.", "error");
    }
}

// Main execution cycle: reads UI state -> runs calculations -> updates reports & redraws canvas
function updateAndRecalculate() {
    const params = {
        pageWidth: parseFloat(document.getElementById("input-page-width").value) || 612,
        pageHeight: parseFloat(document.getElementById("input-page-height").value) || 792,
        baseline: parseFloat(document.getElementById("input-baseline").value) || 12,
        marginTopTarget: parseFloat(document.getElementById("input-margin-top").value) || 54,
        marginBottomTarget: parseFloat(document.getElementById("input-margin-bottom").value) || 54,
        marginLeftTarget: parseFloat(document.getElementById("input-margin-left").value) || 54,
        marginRightTarget: parseFloat(document.getElementById("input-margin-right").value) || 54,
        rowCount: parseInt(document.getElementById("input-row-count").value, 10) || 5,
        rowGutterMultiplier: parseInt(document.getElementById("input-row-gutter-mult").value, 10) || 1,
        columnCount: parseInt(document.getElementById("input-column-count").value, 10) || 3,
        columnGutter: parseFloat(document.getElementById("input-column-gutter").value) || 18,
        marginAdjustmentType: document.getElementById("select-adjustment-type").value
    };

    const res = calculateGrid(params);
    updateMathReportUI(res);
    drawLivePreviewCanvas(res);
    return res;
}

// Safely updates text nodes of the mathematical metrics report card
function updateMathReportUI(res) {
    document.getElementById("report-active-height").textContent = `${res.activeHeight} pt`;
    document.getElementById("report-baseline-steps").textContent = res.baselineSteps;
    document.getElementById("report-row-height").textContent = `${res.rowHeight} pt`;
    document.getElementById("report-row-mult").textContent = res.rowHeightMultiplier;
    document.getElementById("report-row-gutter").textContent = `${res.rowGutter} pt`;
    document.getElementById("report-col-width").textContent = `${res.columnWidth} pt`;
    document.getElementById("report-margin-top").textContent = res.marginTop;
    document.getElementById("report-margin-bottom").textContent = res.marginBottom;

    const discrepancyStatus = document.getElementById("discrepancy-status");
    if (discrepancyStatus) {
        const formattedDisc = res.discrepancyHeight.toFixed(2);
        
        if (res.discrepancyHeight > 0) {
            discrepancyStatus.textContent = `Discrepancy: +${formattedDisc} pt (Adjusted)`;
            discrepancyStatus.setAttribute("variant", "notice");
        } else if (res.discrepancyHeight < 0) {
            discrepancyStatus.textContent = `Discrepancy: ${formattedDisc} pt (Adjusted)`;
            discrepancyStatus.setAttribute("variant", "notice");
        } else {
            discrepancyStatus.textContent = `Perfect Baseline Lock ✓`;
            discrepancyStatus.setAttribute("variant", "positive");
        }
    }
}

// Draws miniature visualization layout inside HTML5 Canvas
// Resolves theme-aware canvas colors dynamically based on standard prefers-color-scheme media queries
function getThemeColors() {
    const isLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    if (isLight) {
        return {
            canvasBg: "#eaeaea",
            pageBg: "#ffffff",
            pageBorder: "rgba(0, 0, 0, 0.12)",
            baselineGrid: "rgba(0, 0, 0, 0.05)",
            columnsBg: "rgba(112, 37, 217, 0.04)",
            columnsBorder: "rgba(112, 37, 217, 0.22)",
            rowGuide: "rgba(224, 30, 90, 0.35)",
            gutterBg: "rgba(6, 176, 191, 0.04)",
            activeMarginBorder: "rgba(6, 176, 191, 0.65)"
        };
    } else {
        return {
            canvasBg: "#0f0f11",
            pageBg: "#1a1a1f",
            pageBorder: "rgba(255, 255, 255, 0.08)",
            baselineGrid: "rgba(255, 255, 255, 0.03)",
            columnsBg: "rgba(138, 63, 252, 0.05)",
            columnsBorder: "rgba(138, 63, 252, 0.22)",
            rowGuide: "rgba(224, 30, 90, 0.35)",
            gutterBg: "rgba(6, 176, 191, 0.04)",
            activeMarginBorder: "rgba(6, 176, 191, 0.55)"
        };
    }
}

// Draws miniature visualization layout inside HTML5 Canvas
function drawLivePreviewCanvas(res) {
    const canvas = document.getElementById("preview-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const colors = getThemeColors();

    // Reset Canvas background dynamically based on active theme colors
    ctx.fillStyle = colors.canvasBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Layout Scale parameters
    const pad = 20;
    const availW = canvas.width - (pad * 2);
    const availH = canvas.height - (pad * 2);

    const scale = Math.min(availW / res.pageWidth, availH / res.pageHeight);
    const drawW = res.pageWidth * scale;
    const drawH = res.pageHeight * scale;
    const startX = (canvas.width - drawW) / 2;
    const startY = (canvas.height - drawH) / 2;

    // 1. Draw Page Boundary Frame using theme colors
    ctx.fillStyle = colors.pageBg;
    ctx.fillRect(startX, startY, drawW, drawH);
    ctx.strokeStyle = colors.pageBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(startX, startY, drawW, drawH);

    // Convert dimensions to scaled coordinate systems
    const mt = res.marginTop * scale;
    const mb = res.marginBottom * scale;
    const ml = res.marginLeft * scale;
    const mr = res.marginRight * scale;

    const activeX = startX + ml;
    const activeY = startY + mt;
    const activeW = drawW - ml - mr;
    const activeH = drawH - mt - mb;

    // 2. Draw Baseline Grid ticks on page
    ctx.strokeStyle = colors.baselineGrid;
    ctx.lineWidth = 0.5;
    const tickStep = res.baseline * scale;
    for (let tY = activeY; tY <= activeY + activeH + 0.1; tY += tickStep) {
        ctx.beginPath();
        ctx.moveTo(activeX, tY);
        ctx.lineTo(startX + drawW, tY);
        ctx.stroke();
    }

    // 3. Draw Columns Area using theme colors
    const colCount = res.columnCount;
    const colW = res.columnWidth * scale;
    const colGut = res.columnGutter * scale;

    ctx.fillStyle = colors.columnsBg;
    ctx.strokeStyle = colors.columnsBorder;
    ctx.lineWidth = 0.75;
    for (let i = 0; i < colCount; i++) {
        const cX = activeX + i * (colW + colGut);
        ctx.fillRect(cX, activeY, colW, activeH);
        
        ctx.beginPath();
        ctx.moveTo(cX, activeY);
        ctx.lineTo(cX, activeY + activeH);
        ctx.moveTo(cX + colW, activeY);
        ctx.lineTo(cX + colW, activeY + activeH);
        ctx.stroke();
    }

    // 4. Draw Modular Rows & Horizontal Gutters using theme colors
    const rowCount = res.rowCount;
    const rowH = res.rowHeight * scale;
    const rowGut = res.rowGutter * scale;

    ctx.strokeStyle = colors.rowGuide;
    ctx.lineWidth = 1;
    if (typeof ctx.setLineDash === "function") {
        ctx.setLineDash([2, 2]);
    }

    for (let i = 0; i < rowCount; i++) {
        const rY = activeY + i * (rowH + rowGut);
        
        // Draw horizontal guide markers (avoid duplicating margin bounds)
        if (i > 0) {
            ctx.beginPath();
            ctx.moveTo(activeX, rY);
            ctx.lineTo(activeX + activeW, rY);
            ctx.stroke();
        }
        if (i < rowCount - 1) {
            ctx.beginPath();
            ctx.moveTo(activeX, rY + rowH);
            ctx.lineTo(activeX + activeW, rY + rowH);
            ctx.stroke();

            // Shade the horizontal gutter area dynamically
            ctx.fillStyle = colors.gutterBg;
            ctx.fillRect(activeX, rY + rowH, activeW, rowGut);
        }
    }
    if (typeof ctx.setLineDash === "function") {
        ctx.setLineDash([]); // Reset line dashes
    }

    // 5. Draw Active Layout margins boundary frame
    ctx.strokeStyle = colors.activeMarginBorder; 
    ctx.lineWidth = 1;
    ctx.strokeRect(activeX, activeY, activeW, activeH);
}

// Resolves the true InDesign app host object (handles global injection and module wrappers)
function getAppObject() {
    try {
        if (typeof app !== "undefined" && app && app.documents) {
            return app;
        }
    } catch (e) {}

    try {
        const indesign = require("indesign");
        if (indesign.app && indesign.app.documents) {
            return indesign.app;
        }
        if (indesign.documents) {
            return indesign;
        }
    } catch (e) {}

    return null;
}

// Resolves target InDesign pages to apply grid to (supports Page, Parent Spread, All Parents)
function getTargetPages(doc, activePage, targetOption) {
    const targetPages = [];

    if (targetOption === "active-page") {
        if (activePage) {
            targetPages.push(activePage);
        } else {
            targetPages.push(doc.pages.item(0));
        }
    } else if (targetOption === "active-master") {
        let masterSpread = null;
        if (activePage) {
            // Check if activePage is already a master page
            if (activePage.constructor.name === "Page" && activePage.parent.constructor.name === "MasterSpread") {
                masterSpread = activePage.parent;
            } else {
                masterSpread = activePage.appliedMaster;
            }
        }
        
        if (masterSpread && masterSpread.isValid) {
            const msPages = masterSpread.pages.everyItem().getElements();
            targetPages.push(...msPages);
        } else if (doc.masterSpreads.length > 0) {
            // Fallback to first master spread
            const msPages = doc.masterSpreads.item(0).pages.everyItem().getElements();
            targetPages.push(...msPages);
        }
    } else if (targetOption === "all-masters") {
        const spreads = doc.masterSpreads.everyItem().getElements();
        for (let spread of spreads) {
            if (spread.isValid) {
                const msPages = spread.pages.everyItem().getElements();
                targetPages.push(...msPages);
            }
        }
    }

    return targetPages;
}

// Triggers active InDesign Document geometry extraction
async function captureDocumentGeometry() {
    try {
        const app = getAppObject();

        if (!app || !app.documents || app.documents.length === 0) {
            showStatus("No active document found. Open one first.", "error");
            return;
        }

        const indesign = require("indesign");

        // Resolve points measurement units with robust enum fallback
        const pointsUnits = (indesign.MeasurementUnits && (indesign.MeasurementUnits.POINTS || indesign.MeasurementUnits.points)) || 2054188905;

        const doc = app.activeDocument;
        const page = app.activeWindow ? app.activeWindow.activePage : doc.pages.item(0);

        // Keep track of user original ruler preferences
        const originalYUnits = doc.viewPreferences.verticalMeasurementUnits;
        const originalXUnits = doc.viewPreferences.horizontalMeasurementUnits;

        // Script strictly in Points to maintain math integrity
        doc.viewPreferences.verticalMeasurementUnits = pointsUnits;
        doc.viewPreferences.horizontalMeasurementUnits = pointsUnits;

        // Retrieve document measurements
        const pageHeight = doc.documentPreferences.pageHeight;
        const pageWidth = doc.documentPreferences.pageWidth;
        
        const marginTop = page.marginPreferences.top;
        const marginBottom = page.marginPreferences.bottom;
        const marginLeft = page.marginPreferences.left;
        const marginRight = page.marginPreferences.right;
        const colCount = page.marginPreferences.columnCount;
        const colGutter = page.marginPreferences.columnGutter;
        
        // Restore units
        doc.viewPreferences.verticalMeasurementUnits = originalYUnits;
        doc.viewPreferences.horizontalMeasurementUnits = originalXUnits;

        // Populate fields
        document.getElementById("input-page-width").value = parseFloat(pageWidth.toFixed(2));
        document.getElementById("input-page-height").value = parseFloat(pageHeight.toFixed(2));
        document.getElementById("input-margin-top").value = parseFloat(marginTop.toFixed(2));
        document.getElementById("input-margin-bottom").value = parseFloat(marginBottom.toFixed(2));
        document.getElementById("input-margin-left").value = parseFloat(marginLeft.toFixed(2));
        document.getElementById("input-margin-right").value = parseFloat(marginRight.toFixed(2));
        document.getElementById("input-column-count").value = colCount;
        document.getElementById("input-column-gutter").value = parseFloat(colGutter.toFixed(2));

        updateAndRecalculate();
        showStatus("Active document geometry captured successfully!", "success");
    } catch (e) {
        showStatus("Capture failed: " + e.message, "error");
    }
}

// Modifies margins, creates the master baseline grid, and adds tagged modular row guides in InDesign
async function generateGridInDocument() {
    try {
        const app = getAppObject();

        if (!app || !app.documents || app.documents.length === 0) {
            showStatus("No open InDesign document to generate grid.", "error");
            return;
        }

        const indesign = require("indesign");

        const res = updateAndRecalculate();
        if (!res) return;

        // Resolve enums using highly resilient cross-version fallback mappings
        const pointsUnits = (indesign.MeasurementUnits && (indesign.MeasurementUnits.POINTS || indesign.MeasurementUnits.points)) || 2054188905;
        const baselineRelative = (indesign.BaselineGridRelativeOption && (indesign.BaselineGridRelativeOption.TOP_OF_PAGE || indesign.BaselineGridRelativeOption.topOfPage)) || 1162766196;
        const horizEnum = (indesign.HorizontalOrVertical && (indesign.HorizontalOrVertical.HORIZONTAL || indesign.HorizontalOrVertical.horizontal)) || 1635348840;
        const magentaColor = (indesign.UIColors && (indesign.UIColors.MAGENTA || indesign.UIColors.magenta)) || 1766680430;

        const targetOption = document.getElementById("select-target-page").value;

        // Wrap operations inside an atomic transaction for single undo support in InDesign
        app.doScript(() => {
            const doc = app.activeDocument;
            const activePage = app.activeWindow ? app.activeWindow.activePage : doc.pages.item(0);
            const targetPages = getTargetPages(doc, activePage, targetOption);

            // Temporarily change ruler units to points
            const originalYUnits = doc.viewPreferences.verticalMeasurementUnits;
            const originalXUnits = doc.viewPreferences.horizontalMeasurementUnits;
            doc.viewPreferences.verticalMeasurementUnits = pointsUnits;
            doc.viewPreferences.horizontalMeasurementUnits = pointsUnits;

            // Setup InDesign master document Baseline Grid
            doc.gridPreferences.baselineGridIncrement = res.baseline;
            doc.gridPreferences.baselineStart = res.marginTop;
            doc.gridPreferences.baselineGridRelativeOption = baselineRelative;
            doc.gridPreferences.baselineGridShown = true;

            // 1. Collect all unique parent spreads from target pages to prevent redundant clearing loops
            const uniqueSpreads = new Set();
            for (let tPage of targetPages) {
                if (tPage.parent && (tPage.parent.constructor.name === "Spread" || tPage.parent.constructor.name === "MasterSpread")) {
                    uniqueSpreads.add(tPage.parent);
                }
            }

            // 2. Perform all clearance sweeps FIRST across target pages and unique spreads to avoid self-deletion overlaps
            for (let tPage of targetPages) {
                const pageGuides = tPage.guides.everyItem().getElements();
                for (let g of pageGuides) {
                    if (g.label === "harmonious-grid-guide" || g.extractLabel("harmonious-grid") === "true") {
                        g.remove();
                    }
                }
            }

            for (let spread of uniqueSpreads) {
                const spreadGuides = spread.guides.everyItem().getElements();
                for (let g of spreadGuides) {
                    if (g.label === "harmonious-grid-guide" || g.extractLabel("harmonious-grid") === "true") {
                        g.remove();
                    }
                }
            }

            // 3. Draw the new harmonious grids and modular rows safely
            for (let tPage of targetPages) {
                // Apply margins and column details
                tPage.marginPreferences.top = res.marginTop;
                tPage.marginPreferences.bottom = res.marginBottom;
                tPage.marginPreferences.left = res.marginLeft;
                tPage.marginPreferences.right = res.marginRight;
                tPage.marginPreferences.columnCount = res.columnCount;
                tPage.marginPreferences.columnGutter = res.columnGutter;

                // Draw horizontal guide lanes for modular rows
                const Rc = res.rowCount;
                const Gr = res.rowGutter;
                const H_row = res.rowHeight;
                const Mt = res.marginTop;

                for (let i = 0; i < Rc; i++) {
                    const rowTop = Mt + i * (H_row + Gr);
                    const rowBottom = rowTop + H_row;

                    // Draw top horizontal guide of row (skipping first row top since it matches margin)
                    if (i > 0) {
                        const g = tPage.guides.add();
                        g.orientation = horizEnum;
                        g.location = parseFloat(rowTop.toFixed(4));
                        g.label = "harmonious-grid-guide";
                        g.insertLabel("harmonious-grid", "true"); // Cross-platform persistent metadata tag
                        g.guideColor = magentaColor;
                    }

                    // Draw bottom horizontal guide of row (skipping last row bottom since it matches margin)
                    if (i < Rc - 1) {
                        const g = tPage.guides.add();
                        g.orientation = horizEnum;
                        g.location = parseFloat(rowBottom.toFixed(4));
                        g.label = "harmonious-grid-guide";
                        g.insertLabel("harmonious-grid", "true"); // Cross-platform persistent metadata tag
                        g.guideColor = magentaColor;
                    }
                }
            }

            // Restore user original units
            doc.viewPreferences.verticalMeasurementUnits = originalYUnits;
            doc.viewPreferences.horizontalMeasurementUnits = originalXUnits;
        }, indesign.ScriptLanguage.UXPSCRIPT || indesign.ScriptLanguage.UXP, undefined, indesign.UndoModes.ENTIRE_SCRIPT, "Generate Harmonious Grid");

        showStatus("Harmonious Grid generated! Baseline lock complete.", "success");
    } catch (e) {
        showStatus("Generation error: " + e.message, "error");
    }
}

// Clears all guide lines created by this extension in active page
async function clearGuidesFromDocument() {
    try {
        const app = getAppObject();

        if (!app || !app.documents || app.documents.length === 0) {
            showStatus("No active document found to clear guides.", "error");
            return;
        }

        const indesign = require("indesign");

        const targetOption = document.getElementById("select-target-page").value;
        let clearedCount = 0;
        app.doScript(() => {
            const doc = app.activeDocument;
            const activePage = app.activeWindow ? app.activeWindow.activePage : doc.pages.item(0);
            const targetPages = getTargetPages(doc, activePage, targetOption);

            for (let tPage of targetPages) {
                // Clear page-level guides
                const pageGuides = tPage.guides.everyItem().getElements();
                for (let g of pageGuides) {
                    if (g.label === "harmonious-grid-guide" || g.extractLabel("harmonious-grid") === "true") {
                        g.remove();
                        clearedCount++;
                    }
                }

                // Clear spread-level guides crossing over or associated with this parent layout
                if (tPage.parent && (tPage.parent.constructor.name === "Spread" || tPage.parent.constructor.name === "MasterSpread")) {
                    const spreadGuides = tPage.parent.guides.everyItem().getElements();
                    for (let g of spreadGuides) {
                        if (g.label === "harmonious-grid-guide" || g.extractLabel("harmonious-grid") === "true") {
                            g.remove();
                            clearedCount++;
                        }
                    }
                }
            }
        }, indesign.ScriptLanguage.UXPSCRIPT || indesign.ScriptLanguage.UXP, undefined, indesign.UndoModes.ENTIRE_SCRIPT, "Clear Harmonious Grid Guides");

        showStatus(`Successfully cleared ${clearedCount} modular grid guides.`, "success");
    } catch (e) {
        showStatus("Clear guides failed: " + e.message, "error");
    }
}

// Displays temporary feedback banner to user non-blockingly
let statusTimeout = null;
function showStatus(text, type = "success") {
    const banner = document.getElementById("status-banner");
    const icon = document.getElementById("status-icon");
    const statusText = document.getElementById("status-text");

    if (statusTimeout) {
        clearTimeout(statusTimeout);
    }

    // Set status message text content safely
    statusText.textContent = text;
    
    // Set appropriate classes and icons
    banner.className = `status-banner ${type}`;
    if (type === "success") {
        icon.textContent = "✓";
    } else if (type === "error") {
        icon.textContent = "✕";
    } else {
        icon.textContent = "⚠";
    }

    // Trigger visual fade in
    banner.classList.remove("hidden");

    // Hide after 4 seconds
    statusTimeout = setTimeout(() => {
        banner.classList.add("hidden");
    }, 4000);
}
