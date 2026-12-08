/**
 * Coco Valley Richnez Waterpark — Barcode & Thermal Receipt Engine
 * High-performance, zero-dependency client-side Code 128 vector barcode renderer
 * and professional thermal receipt printing system.
 */
(function(window) {
    'use strict';

    const CocoBarcode = {
        patterns: [
            "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
            "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
            "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
            "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
            "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
            "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
            "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
            "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
            "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
            "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
            "114131", "311141", "411131", "211412", "211214", "211232", "2331112"
        ],

        escape(str) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        encodeCode128B(text) {
            const textStr = String(text || '').trim();
            if (!textStr) return '';

            const sequence = [this.patterns[104]]; // Start B
            let checksum = 104;

            for (let i = 0; i < textStr.length; i++) {
                let val = textStr.charCodeAt(i) - 32;
                if (val < 0 || val > 94) val = 0; // fallback to space
                checksum += val * (i + 1);
                sequence.push(this.patterns[val]);
            }

            sequence.push(this.patterns[checksum % 103]);
            sequence.push(this.patterns[106]); // Stop pattern

            return sequence.join('');
        },

        /**
         * Render a crisp, authentic vector Code 128 SVG.
         */
        renderSVG(code, options = {}) {
            const textStr = String(code || '').trim();
            if (!textStr) return '';

            const moduleWidth = options.moduleWidth || 2;
            const height = options.height || 52;
            const quietZone = options.quietZone !== undefined ? options.quietZone : 10;
            const showText = options.showText !== undefined ? options.showText : true;
            const fontSize = options.fontSize || 13;
            const customText = options.text || textStr;
            const fillColor = options.fill || '#000000';
            const bgColor = options.background || '#ffffff';

            const widthStr = this.encodeCode128B(textStr);
            if (!widthStr) return '';

            let totalModules = 0;
            for (let i = 0; i < widthStr.length; i++) {
                totalModules += parseInt(widthStr[i], 10);
            }

            const svgWidth = (totalModules + quietZone * 2) * moduleWidth;
            const textSpace = showText ? (fontSize + 12) : 0;
            const svgHeight = height + textSpace;

            let curX = quietZone * moduleWidth;
            let bars = [];
            for (let i = 0; i < widthStr.length; i++) {
                const w = parseInt(widthStr[i], 10) * moduleWidth;
                if (i % 2 === 0) {
                    bars.push(`<rect x="${curX.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="${fillColor}" />`);
                }
                curX += w;
            }

            const textSvg = showText ? `
                <text x="${(svgWidth / 2).toFixed(1)}" y="${(height + fontSize + 2).toFixed(1)}" text-anchor="middle" font-family="Consolas, Monaco, ui-monospace, 'Courier New', monospace" font-size="${fontSize}" font-weight="700" letter-spacing="2.5px" fill="#111827">${this.escape(customText)}</text>
            ` : '';

            const bgRect = bgColor !== 'transparent' ? `<rect width="${svgWidth}" height="${svgHeight}" fill="${bgColor}" />` : '';

            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth} ${svgHeight}" width="${svgWidth}" height="${svgHeight}" class="coco-barcode-svg" style="display:block; margin:0 auto; max-width:100%; height:auto; shape-rendering:crispEdges; background:${bgColor};">${bgRect}${bars.join('')}${textSvg}</svg>`;
        },

        /**
         * Render a modern, high-tech scanner pass badge.
         */
        renderBadgeHTML(code, options = {}) {
            const title = options.title || 'DIGITAL ENTRY PASS';
            const subtitle = options.subtitle || 'Scan barcode at entrance turnstiles';
            const svg = this.renderSVG(code, {
                height: options.height || 54,
                moduleWidth: options.moduleWidth || 2,
                showText: options.showText !== undefined ? options.showText : true,
                fontSize: options.fontSize || 13,
                text: options.text || code
            });

            return `
                <div class="coco-barcode-badge ${options.compact ? 'compact' : ''}">
                    <div class="coco-barcode-badge-header">
                        <span class="coco-barcode-scanner-icon"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></span>
                        <span class="coco-barcode-badge-title">${this.escape(title)}</span>
                        <span class="coco-barcode-scanner-icon"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></span>
                    </div>
                    <div class="coco-barcode-scanner-target">
                        <div class="coco-barcode-corner tl"></div>
                        <div class="coco-barcode-corner tr"></div>
                        <div class="coco-barcode-corner bl"></div>
                        <div class="coco-barcode-corner br"></div>
                        <div class="coco-barcode-laser-line"></div>
                        <div class="coco-barcode-svg-container">
                            ${svg}
                        </div>
                    </div>
                    <div class="coco-barcode-badge-footer">
                        <div class="coco-barcode-subtext">${this.escape(subtitle)}</div>
                    </div>
                </div>
            `;
        },

        /**
         * Pure client-side QR Code SVG generator (Versions 1-6, Byte mode, EC level M).
         * Zero dependencies, crisp vector rendering.
         */
        renderQRCodeSVG(text, options = {}) {
            const str = String(text || '').trim();
            if (!str) return '';
            const size = options.size || 180;
            const fg = options.fg || '#0f172a';
            const bg = options.bg || '#ffffff';

            const exp = new Array(512).fill(0);
            const log = new Array(256).fill(0);
            let x = 1;
            for (let i = 0; i < 255; i++) {
                exp[i] = x;
                log[x] = i;
                x <<= 1;
                if (x & 0x100) x ^= 0x11d;
            }
            for (let i = 255; i < 512; i++) {
                exp[i] = exp[i - 255];
            }
            function gfMul(a, b) {
                if (a === 0 || b === 0) return 0;
                return exp[log[a] + log[b]];
            }
            function getRsPoly(ecLen) {
                let poly = [1];
                for (let i = 0; i < ecLen; i++) {
                    const next = [1, exp[i]];
                    const res = new Array(poly.length + 1).fill(0);
                    for (let j = 0; j < poly.length; j++) {
                        for (let k = 0; k < 2; k++) {
                            res[j + k] ^= gfMul(poly[j], next[k]);
                        }
                    }
                    poly = res;
                }
                return poly;
            }
            function calcEC(data, ecLen) {
                const poly = getRsPoly(ecLen);
                const res = data.concat(new Array(ecLen).fill(0));
                for (let i = 0; i < data.length; i++) {
                    const coef = res[i];
                    if (coef !== 0) {
                        for (let j = 0; j < poly.length; j++) {
                            res[i + j] ^= gfMul(poly[j], coef);
                        }
                    }
                }
                return res.slice(data.length);
            }

            const bytes = [];
            for (let i = 0; i < str.length; i++) {
                const code = str.charCodeAt(i);
                if (code < 128) bytes.push(code);
                else {
                    bytes.push(code & 0xff);
                }
            }
            const len = bytes.length;

            const versions = [
                [1, 21, 16, 10, []],
                [2, 25, 28, 16, [6, 18]],
                [3, 29, 44, 26, [6, 22]],
                [4, 33, 64, 36, [6, 26]],
                [5, 37, 86, 48, [6, 30]],
                [6, 41, 108, 64, [6, 34]]
            ];

            let chosen = null;
            for (let v = 0; v < versions.length; v++) {
                if (len + 2 <= versions[v][2]) {
                    chosen = versions[v];
                    break;
                }
            }
            if (!chosen) chosen = versions[versions.length - 1];

            const [ver, mSize, dataCapacity, ecLen, alignLocs] = chosen;

            let bits = [0, 1, 0, 0];
            for (let i = 7; i >= 0; i--) bits.push((len >> i) & 1);
            for (let b of bytes) {
                for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
            }

            const totalBits = dataCapacity * 8;
            const termLen = Math.min(4, Math.max(0, totalBits - bits.length));
            for (let i = 0; i < termLen; i++) bits.push(0);
            while (bits.length % 8 !== 0) bits.push(0);

            const padBytes = [0xEC, 0x11];
            let padIdx = 0;
            while (bits.length < totalBits) {
                const pb = padBytes[padIdx % 2];
                for (let i = 7; i >= 0; i--) bits.push((pb >> i) & 1);
                padIdx++;
            }

            const dataCodewords = [];
            for (let i = 0; i < bits.length; i += 8) {
                let val = 0;
                for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
                dataCodewords.push(val);
            }

            const ecCodewords = calcEC(dataCodewords, ecLen);
            const allCodewords = dataCodewords.concat(ecCodewords);

            const matrix = Array.from({ length: mSize }, () => new Array(mSize).fill(null));
            const reserved = Array.from({ length: mSize }, () => new Array(mSize).fill(false));

            function placeFinder(r0, c0) {
                for (let r = -1; r <= 7; r++) {
                    for (let c = -1; c <= 7; c++) {
                        const row = r0 + r;
                        const col = c0 + c;
                        if (row >= 0 && row < mSize && col >= 0 && col < mSize) {
                            const isOuter = (r === -1 || r === 7 || c === -1 || c === 7);
                            const isBox = (r === 0 || r === 6 || c === 0 || c === 6);
                            const isCenter = (r >= 2 && r <= 4 && c >= 2 && c <= 4);
                            if (isOuter) matrix[row][col] = 0;
                            else if (isBox || isCenter) matrix[row][col] = 1;
                            else matrix[row][col] = 0;
                            reserved[row][col] = true;
                        }
                    }
                }
            }

            placeFinder(0, 0);
            placeFinder(0, mSize - 7);
            placeFinder(mSize - 7, 0);

            if (alignLocs && alignLocs.length) {
                for (let ar of alignLocs) {
                    for (let ac of alignLocs) {
                        if (reserved[ar][ac]) continue;
                        for (let r = -2; r <= 2; r++) {
                            for (let c = -2; c <= 2; c++) {
                                const row = ar + r;
                                const col = ac + c;
                                const isEdge = (Math.abs(r) === 2 || Math.abs(c) === 2);
                                const isCent = (r === 0 && c === 0);
                                matrix[row][col] = (isEdge || isCent) ? 1 : 0;
                                reserved[row][col] = true;
                            }
                        }
                    }
                }
            }

            for (let i = 8; i < mSize - 8; i++) {
                if (!reserved[6][i]) {
                    matrix[6][i] = (i % 2 === 0) ? 1 : 0;
                    reserved[6][i] = true;
                }
                if (!reserved[i][6]) {
                    matrix[i][6] = (i % 2 === 0) ? 1 : 0;
                    reserved[i][6] = true;
                }
            }

            matrix[4 * ver + 9][8] = 1;
            reserved[4 * ver + 9][8] = true;

            for (let i = 0; i < 9; i++) {
                reserved[8][i] = true;
                reserved[i][8] = true;
                reserved[8][mSize - 1 - i] = true;
                reserved[mSize - 1 - i][8] = true;
            }

            const dataBits = [];
            for (let cw of allCodewords) {
                for (let b = 7; b >= 0; b--) dataBits.push((cw >> b) & 1);
            }

            let bitIdx = 0;
            let upward = true;
            for (let right = mSize - 1; right > 0; right -= 2) {
                if (right === 6) right--;
                for (let vert = 0; vert < mSize; vert++) {
                    const r = upward ? (mSize - 1 - vert) : vert;
                    for (let c = right; c >= right - 1; c--) {
                        if (!reserved[r][c]) {
                            const bit = (bitIdx < dataBits.length) ? dataBits[bitIdx++] : 0;
                            const mask = ((r + c) % 2 === 0) ? 1 : 0;
                            matrix[r][c] = bit ^ mask;
                        }
                    }
                }
                upward = !upward;
            }

            const fmtBits = [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0];
            const coordsTopLeft = [
                [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
                [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
            ];
            for (let i = 0; i < 15; i++) {
                matrix[coordsTopLeft[i][0]][coordsTopLeft[i][1]] = fmtBits[i];
            }
            for (let i = 0; i < 7; i++) {
                matrix[8][mSize - 1 - i] = fmtBits[i];
            }
            for (let i = 7; i < 15; i++) {
                matrix[mSize - 15 + i][8] = fmtBits[i];
            }

            const quiet = 2;
            const totalSvgSize = mSize + quiet * 2;
            const rects = [];
            for (let r = 0; r < mSize; r++) {
                for (let c = 0; c < mSize; c++) {
                    if (matrix[r][c] === 1) {
                        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" />`);
                    }
                }
            }

            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSvgSize} ${totalSvgSize}" width="${size}" height="${size}" class="coco-qr-svg" style="display:block; margin:0 auto; background:${bg}; shape-rendering:crispEdges; border-radius:10px;"><rect width="100%" height="100%" fill="${bg}" /><g fill="${fg}">${rects.join('')}</g></svg>`;
        },

        renderQRBadgeHTML(code, options = {}) {
            const title = options.title || 'OFFICIAL BOOKING QR CODE';
            const subtitle = options.subtitle || 'Present this QR code at front desk counter for staff verification & counter payment';
            const display = options.display || code;
            const svg = this.renderQRCodeSVG(code, { size: options.size || 180 });

            return `
                <div class="coco-barcode-badge coco-qr-badge ${options.compact ? 'compact' : ''}" style="background:#ffffff; border:2px solid #0284c7; border-radius:16px; padding:1.25rem 1.5rem; text-align:center; box-shadow:0 8px 24px rgba(2, 132, 199, 0.08); margin:1rem auto; max-width:440px;">
                    <div class="coco-barcode-badge-header" style="display:flex; align-items:center; justify-content:center; gap:0.5rem; margin-bottom:0.75rem; color:#0284c7;">
                        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
                        <span class="coco-barcode-badge-title" style="font-size:0.85rem; font-weight:800; letter-spacing:1px; text-transform:uppercase; color:#0369a1;">${this.escape(title)}</span>
                    </div>
                    <div class="coco-barcode-scanner-target" style="position:relative; padding:1rem; background:#f8fafc; border:1px dashed #bae6fd; border-radius:12px; margin:0.35rem 0;">
                        <div class="coco-barcode-corner tl" style="position:absolute; top:4px; left:4px; width:14px; height:14px; border-color:#0284c7; border-style:solid; border-width:3px 0 0 3px; border-top-left-radius:4px;"></div>
                        <div class="coco-barcode-corner tr" style="position:absolute; top:4px; right:4px; width:14px; height:14px; border-color:#0284c7; border-style:solid; border-width:3px 3px 0 0; border-top-right-radius:4px;"></div>
                        <div class="coco-barcode-corner bl" style="position:absolute; bottom:4px; left:4px; width:14px; height:14px; border-color:#0284c7; border-style:solid; border-width:0 0 3px 3px; border-bottom-left-radius:4px;"></div>
                        <div class="coco-barcode-corner br" style="position:absolute; bottom:4px; right:4px; width:14px; height:14px; border-color:#0284c7; border-style:solid; border-width:0 3px 3px 0; border-bottom-right-radius:4px;"></div>
                        <div class="coco-barcode-svg-container" style="display:flex; justify-content:center; align-items:center;">
                            ${svg}
                        </div>
                        <div style="margin-top:0.65rem; font-family:Consolas, Monaco, monospace; font-size:1.15rem; font-weight:800; letter-spacing:2px; color:#0f172a;">
                            ${this.escape(display)}
                        </div>
                    </div>
                    <div class="coco-barcode-badge-footer" style="margin-top:0.75rem;">
                        <div class="coco-barcode-subtext" style="font-size:0.8rem; color:#475569; font-weight:600; line-height:1.4;">${this.escape(subtitle)}</div>
                    </div>
                </div>
            `;
        },

        /**
         * Render official POS thermal receipt (80mm standard roll format).
         */
        renderThermalReceiptHTML(sale, options = {}) {
            const s = sale || {};
            const items = Array.isArray(s.items) ? s.items : [];
            const receiptNo = s.receipt_no || ('CVR-POS-' + Date.now().toString().slice(-6));
            const dateStr = s.date || s.created_at || new Date().toLocaleString();
            const cashier = s.cashier_name || 'Counter Staff';
            const customer = s.customer_name || 'Walk-in Guest';
            const payMethod = s.payment_method || 'Cash';
            const payRef = s.payment_reference ? `(${s.payment_reference})` : '';

            const subtotal = parseFloat(s.subtotal !== undefined ? s.subtotal : (s.grand_total || 0));
            const discount = parseFloat(s.discount_total || 0);
            const grandTotal = parseFloat(s.grand_total !== undefined ? s.grand_total : subtotal);
            const cash = parseFloat(s.cash_received !== undefined ? s.cash_received : grandTotal);
            const change = parseFloat(s.change_amount !== undefined ? s.change_amount : Math.max(0, cash - grandTotal));

            // Philippine VAT breakdown (12%)
            const vatableSales = grandTotal / 1.12;
            const vatAmount = parseFloat(s.vat_amount !== undefined ? s.vat_amount : (grandTotal - vatableSales));

            const totalItemCount = items.reduce((acc, i) => acc + (parseInt(i.quantity, 10) || 1), 0);

            const barcodeSvg = this.renderSVG(receiptNo, {
                height: 44,
                moduleWidth: 1.8,
                showText: true,
                fontSize: 11,
                text: `* ${receiptNo} *`
            });

            const footerMsg = options.footerMessage || 'Thank you for visiting Coco Valley Richnez Waterpark! Have a splash-tastic day!';

            return `
                <div class="thermal-receipt" id="receiptPrintArea">
                    <div class="receipt-header">
                        <div class="receipt-logo-title">COCO VALLEY RICHNEZ</div>
                        <div class="receipt-logo-sub">WATERPARK & RESORT</div>
                        <div class="receipt-info-line">Molino-Paliparan Rd, Brgy. Paliparan 3</div>
                        <div class="receipt-info-line">Dasmariñas City, Cavite 4114</div>
                        <div class="receipt-info-line">Tel: +63 917 123 4567 | (046) 416-2000</div>
                        <div class="receipt-info-line">VAT Reg TIN: 420-789-123-00000</div>
                        <div class="receipt-info-line">MIN: 240809110291 • Serial: CVR-POS-01</div>
                    </div>

                    <div class="receipt-divider-double"></div>

                    <div class="receipt-meta-grid">
                        <div class="meta-row"><span>Receipt No:</span><strong>${this.escape(receiptNo)}</strong></div>
                        <div class="meta-row"><span>Date &amp; Time:</span><span>${this.escape(dateStr)}</span></div>
                        <div class="meta-row"><span>Cashier:</span><span>${this.escape(cashier)}</span></div>
                        <div class="meta-row"><span>Terminal:</span><span>POS Station #01 (Front Desk)</span></div>
                        <div class="meta-row"><span>Customer:</span><span>${this.escape(customer)}</span></div>
                        <div class="meta-row"><span>Payment:</span><span>${this.escape(payMethod)} ${this.escape(payRef)}</span></div>
                    </div>

                    <div class="receipt-divider"></div>

                    <table class="receipt-items-table">
                        <thead>
                            <tr>
                                <th style="text-align:left; width:52%;">Item Description</th>
                                <th style="text-align:center; width:14%;">Qty</th>
                                <th style="text-align:right; width:17%;">Price</th>
                                <th style="text-align:right; width:17%;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.length > 0 ? items.map(i => {
                                const q = parseInt(i.quantity, 10) || 1;
                                const p = parseFloat(i.price !== undefined ? i.price : (i.unit_price || 0));
                                const tot = parseFloat(i.subtotal !== undefined ? i.subtotal : (p * q));
                                const name = i.product_name || i.name || 'Item';
                                return `
                                    <tr>
                                        <td class="item-name">${this.escape(name)}</td>
                                        <td style="text-align:center;">${q}</td>
                                        <td style="text-align:right;">₱${p.toFixed(2)}</td>
                                        <td style="text-align:right; font-weight:700;">₱${tot.toFixed(2)}</td>
                                    </tr>
                                `;
                            }).join('') : `
                                <tr>
                                    <td colspan="4" style="text-align:center; padding:4px 0;">Official POS Sales Transaction</td>
                                </tr>
                            `}
                        </tbody>
                    </table>

                    <div class="receipt-divider"></div>

                    <div class="receipt-totals-section">
                        <div class="tot-row"><span>Subtotal:</span><span>₱${subtotal.toFixed(2)}</span></div>
                        ${discount > 0 ? `<div class="tot-row"><span>Discount Total:</span><span>-₱${discount.toFixed(2)}</span></div>` : ''}
                        
                        <div class="tot-row grand-total-row">
                            <span>TOTAL AMOUNT DUE:</span>
                            <span>₱${grandTotal.toFixed(2)}</span>
                        </div>

                        <div class="receipt-divider-dashed"></div>

                        <div class="tot-row"><span>VATable Sales (12%):</span><span>₱${vatableSales.toFixed(2)}</span></div>
                        <div class="tot-row"><span>VAT Amount (12%):</span><span>₱${vatAmount.toFixed(2)}</span></div>
                        <div class="tot-row"><span>VAT-Exempt / Zero-Rated:</span><span>₱0.00</span></div>

                        <div class="receipt-divider-dashed"></div>

                        <div class="tot-row"><span>Tendered (${this.escape(payMethod)}):</span><span>₱${cash.toFixed(2)}</span></div>
                        <div class="tot-row"><span>Change Due:</span><span style="font-weight:700;">₱${change.toFixed(2)}</span></div>
                        <div class="tot-row"><span>Total Item(s) Sold:</span><span>${totalItemCount || s.total_items || 1}</span></div>
                    </div>

                    <div class="receipt-divider-double"></div>

                    <div class="receipt-barcode-section">
                        <div class="receipt-barcode-label">OFFICIAL RECEIPT BARCODE</div>
                        <div class="receipt-barcode-svg-wrap">
                            ${barcodeSvg}
                        </div>
                        <div class="receipt-barcode-scan-hint">Scan for Return, Re-entry Verification, or Audit</div>
                    </div>

                    <div class="receipt-footer">
                        <div class="footer-greeting">${this.escape(footerMsg)}</div>
                        <div class="footer-policies">
                            <div>• Wristband required for pool access &amp; same-day re-entry.</div>
                            <div>• Non-refundable after entrance turnstile scan.</div>
                            <div>• Cavite Ordinance 166: Videoke curfew strictly 10:00 PM.</div>
                        </div>
                        <div class="footer-system-tag">COCO VALLEY SMART RESORT POS SYSTEM</div>
                    </div>
                </div>
            `;
        },

        /**
         * Enterprise-grade bulletproof printing via isolated iframe.
         * Bypasses all SPA CSS overflow clipping, modal scrollbars, dark mode, and browser print glitches.
         */
        printThermalReceipt(receiptDataOrHtml, options = {}) {
            let receiptHtml = '';
            if (typeof receiptDataOrHtml === 'string') {
                receiptHtml = receiptDataOrHtml;
            } else if (typeof receiptDataOrHtml === 'object') {
                receiptHtml = this.renderThermalReceiptHTML(receiptDataOrHtml, options);
            }

            const title = options.title || 'Official Sales Receipt — Coco Valley';

            // Create or reuse hidden print iframe
            let iframe = document.getElementById('cocoPrintFrame');
            if (iframe) iframe.remove();

            iframe = document.createElement('iframe');
            iframe.id = 'cocoPrintFrame';
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            iframe.style.zIndex = '-9999';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>${this.escape(title)}</title>
                    <style>
                        @page {
                            size: 80mm auto;
                            margin: 3mm 4mm;
                        }
                        @media print {
                            html, body {
                                width: 100% !important;
                                margin: 0 !important;
                                padding: 0 !important;
                                background: #ffffff !important;
                                color: #000000 !important;
                            }
                            * {
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                            }
                        }
                        * { box-sizing: border-box; }
                        body {
                            margin: 0;
                            padding: 2mm 0;
                            background: #fff;
                            color: #000;
                            font-family: 'Courier New', Courier, Consolas, Monaco, monospace;
                            font-size: 11px;
                            line-height: 1.35;
                            width: 72mm;
                            margin: 0 auto;
                        }
                        .thermal-receipt {
                            width: 100%;
                            background: #fff;
                            color: #000;
                            padding: 0;
                        }
                        .receipt-header {
                            text-align: center;
                            margin-bottom: 6px;
                        }
                        .receipt-logo-title {
                            font-size: 14px;
                            font-weight: 800;
                            letter-spacing: 0.5px;
                            margin-bottom: 2px;
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        }
                        .receipt-logo-sub {
                            font-size: 11px;
                            font-weight: 700;
                            margin-bottom: 4px;
                            letter-spacing: 1px;
                        }
                        .receipt-info-line {
                            font-size: 9.5px;
                            line-height: 1.3;
                        }
                        .receipt-divider-double {
                            border-top: 2px solid #000;
                            margin: 6px 0;
                        }
                        .receipt-divider {
                            border-top: 1px solid #000;
                            margin: 5px 0;
                        }
                        .receipt-divider-dashed {
                            border-top: 1px dashed #666;
                            margin: 4px 0;
                        }
                        .receipt-meta-grid {
                            font-size: 10px;
                            margin: 4px 0;
                        }
                        .meta-row {
                            display: flex;
                            justify-content: space-between;
                            margin-bottom: 2px;
                        }
                        .receipt-items-table {
                            width: 100%;
                            border-collapse: collapse;
                            margin: 4px 0;
                            font-size: 10px;
                        }
                        .receipt-items-table th {
                            border-bottom: 1px solid #000;
                            padding: 3px 0;
                            font-size: 9.5px;
                            text-transform: uppercase;
                        }
                        .receipt-items-table td {
                            padding: 3px 0;
                            vertical-align: top;
                        }
                        .item-name {
                            word-break: break-word;
                            padding-right: 4px;
                        }
                        .receipt-totals-section {
                            font-size: 10.5px;
                            margin: 4px 0;
                        }
                        .tot-row {
                            display: flex;
                            justify-content: space-between;
                            margin-bottom: 2px;
                        }
                        .grand-total-row {
                            font-size: 13px;
                            font-weight: 800;
                            margin: 4px 0;
                            padding: 3px 0;
                            border-top: 1px solid #000;
                            border-bottom: 1px solid #000;
                        }
                        .receipt-barcode-section {
                            text-align: center;
                            margin: 8px 0 6px 0;
                            padding-top: 4px;
                        }
                        .receipt-barcode-label {
                            font-size: 8.5px;
                            font-weight: 700;
                            letter-spacing: 1px;
                            margin-bottom: 4px;
                        }
                        .receipt-barcode-svg-wrap {
                            margin: 4px auto;
                            display: flex;
                            justify-content: center;
                        }
                        .receipt-barcode-svg-wrap svg {
                            max-width: 95% !important;
                            height: auto !important;
                            display: block;
                            margin: 0 auto;
                        }
                        .receipt-barcode-scan-hint {
                            font-size: 8.5px;
                            color: #333;
                            margin-top: 3px;
                        }
                        .receipt-footer {
                            text-align: center;
                            font-size: 9px;
                            margin-top: 8px;
                            line-height: 1.35;
                        }
                        .footer-greeting {
                            font-weight: 700;
                            margin-bottom: 4px;
                        }
                        .footer-policies {
                            margin-bottom: 6px;
                            color: #222;
                        }
                        .footer-system-tag {
                            font-size: 8px;
                            color: #555;
                            letter-spacing: 0.5px;
                        }
                    </style>
                </head>
                <body>
                    ${receiptHtml}
                </body>
                </html>
            `);
            doc.close();

            setTimeout(() => {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
                setTimeout(() => iframe.remove(), 2000);
            }, 250);
        },

        /**
         * Print official customer admission pass / booking voucher (A4 or standard format).
         */
        printVoucher(booking, options = {}) {
            const b = booking || {};
            const ref = b.booking_id || b.reference_code || 'CVR-RES-VOUCHER';
            const qrRef = b.qr_code || b.qr_token || ref;
            const guestName = b.guest_name || b.customer_name || 'Valued Guest';
            const arrivalDate = b.arrival_date || 'Day Visit';
            const visitTime = b.visit_time || 'General Pass Hours';
            const amenity = b.amenity_type || 'Resort Admission Pass';
            const guestCount = b.guest_count || 1;
            const total = parseFloat(b.total_amount || 0);
            const status = b.status || 'Pending Payment';
            const payStatus = b.payment_status || 'Pending Payment';
            const payMethod = b.payment_method || 'Physical Cash at Counter';
            const isApproved = status.toLowerCase() === 'approved' || payStatus.toLowerCase() === 'paid';
            const isPendingPayment = !isApproved;

            const html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Coco Valley Booking Voucher — ${this.escape(ref)}</title>
                    <style>
                        @page { size: A4 portrait; margin: 12mm 15mm; }
                        @media print {
                            body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                        }
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                            color: #0f172a;
                            background: #fff;
                            margin: 0;
                            padding: 0;
                        }
                        .voucher-container {
                            max-width: 760px;
                            margin: 0 auto;
                            border: 2px dashed #0284c7;
                            border-radius: 16px;
                            padding: 24px;
                            background: #ffffff;
                            box-sizing: border-box;
                        }
                        .v-header {
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                            border-bottom: 2px solid #0284c7;
                            padding-bottom: 16px;
                            margin-bottom: 20px;
                        }
                        .v-brand h1 { margin: 0; font-size: 24px; color: #0369a1; font-weight: 800; letter-spacing: -0.5px; }
                        .v-brand p { margin: 3px 0 0 0; font-size: 12px; color: #64748b; }
                        .v-status {
                            text-align: right;
                        }
                        .v-badge {
                            display: inline-block;
                            padding: 6px 14px;
                            border-radius: 50px;
                            font-weight: 800;
                            font-size: 13px;
                            text-transform: uppercase;
                        }
                        .v-grid {
                            display: grid;
                            grid-template-columns: repeat(2, 1fr);
                            gap: 16px;
                            background: #f8fafc;
                            padding: 16px 20px;
                            border-radius: 12px;
                            border: 1px solid #e2e8f0;
                            margin-bottom: 20px;
                        }
                        .v-field label { display: block; font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
                        .v-field div { font-size: 14px; font-weight: 600; color: #1e293b; }
                        .v-notice {
                            background: #fff1f2;
                            border-left: 4px solid #ef4444;
                            padding: 12px 16px;
                            border-radius: 8px;
                            font-size: 11px;
                            color: #991b1b;
                            line-height: 1.5;
                            margin-top: 16px;
                        }
                        .v-footer {
                            margin-top: 20px;
                            padding-top: 12px;
                            border-top: 1px solid #e2e8f0;
                            text-align: center;
                            font-size: 10px;
                            color: #64748b;
                        }
                    </style>
                </head>
                <body>
                    <div class="voucher-container">
                        <div class="v-header">
                            <div class="v-brand">
                                <h1>COCO VALLEY RICHNEZ WATERPARK</h1>
                                <p>Official Guest Booking Voucher &amp; Verification Pass</p>
                                <p>Molino-Paliparan Road, Paliparan 3, Dasmariñas, Cavite</p>
                            </div>
                            <div class="v-status">
                                ${isApproved 
                                    ? `<span class="v-badge" style="background:#dcfce7; color:#166534; border:1px solid #86efac;">APPROVED &amp; FULLY PAID</span>` 
                                    : ((payStatus.toLowerCase().includes('deposit') || payStatus.toLowerCase().includes('downpayment'))
                                        ? `<span class="v-badge" style="background:#dbeafe; color:#1e40af; border:1px solid #93c5fd;">✓ 50% DEPOSIT PAID (GUARANTEED)</span>`
                                        : `<span class="v-badge" style="background:#fef3c7; color:#92400e; border:1px solid #fde68a;">PENDING DOWNPAYMENT</span>`)}
                                <div style="font-size:11px; color:#64748b; margin-top:4px;">Booking Ref: <strong>${this.escape(ref)}</strong></div>
                            </div>
                        </div>

                        ${(payStatus.toLowerCase().includes('deposit') || payStatus.toLowerCase().includes('downpayment')) ? `
                        <div style="background:#eff6ff; border:2px dashed #3b82f6; border-radius:10px; padding:12px 16px; margin-bottom:18px;">
                            <div style="font-weight:800; color:#1d4ed8; font-size:12px; margin-bottom:4px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                                <span>✓ 50% RESERVATION DEPOSIT VERIFIED &amp; SECURED</span>
                                <span style="background:#ede9fe; color:#4338ca; font-size:10px; font-weight:800; padding:2px 8px; border-radius:12px; border:1px solid #c7d2fe;">⏱️ 2-HR LATE GRACE PERIOD ACTIVE</span>
                            </div>
                            <div style="font-size:11px; color:#1e40af; line-height:1.5;">
                                Your 50% deposit of <strong>₱${(parseFloat(booking.downpayment_amount || (total * 0.5))).toFixed(2)}</strong> is verified. Remaining balance of <strong>₱${(parseFloat(booking.balance_amount !== undefined ? booking.balance_amount : (total * 0.5))).toFixed(2)}</strong> is payable in physical cash or card at the front desk cashier upon arrival.
                            </div>
                            <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #bfdbfe; font-size:11px; color:#3730a3; font-weight:700; display:flex; align-items:center; gap:5px;">
                                <span>⏱️</span> <span>Grace Period: Facility held for up to 2 hours past scheduled arrival (${this.escape(visitTime || '08:00 AM')}). Not forfeited due to traffic delays.</span>
                            </div>
                        </div>
                        ` : (isPendingPayment ? `
                        <div style="background:#fffbeb; border:2px dashed #f59e0b; border-radius:10px; padding:12px 16px; margin-bottom:18px;">
                            <div style="font-weight:800; color:#b45309; font-size:12px; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
                                MANDATORY RESERVATION DOWNPAYMENT POLICY
                            </div>
                            <div style="font-size:11px; color:#78350f; line-height:1.5;">
                                This booking requires an upfront 50% downpayment via GCash QR Ph to guarantee and secure capacity. Remaining balance is payable at the counter upon arrival.
                            </div>
                        </div>
                        ` : '')}

                        <div class="v-grid">
                            <div class="v-field"><label>Lead Guest Name</label><div>${this.escape(guestName)}</div></div>
                            <div class="v-field"><label>Arrival Date &amp; Session</label><div>${this.escape(arrivalDate)} (${this.escape(visitTime)})</div></div>
                            <div class="v-field"><label>Package / Pass Type</label><div>${this.escape(amenity)}</div></div>
                            <div class="v-field"><label>Number of Guests</label><div>${guestCount} Person(s)</div></div>
                            <div class="v-field"><label>Payment Method</label><div>${this.escape(payMethod)}</div></div>
                            <div class="v-field"><label>Payment Status</label><div>${this.escape(payStatus)}</div></div>
                            <div class="v-field" style="grid-column: span 2;">
                                <label>Financial Summary</label>
                                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-top:4px; font-size:13px;">
                                    <span>Total Package: <strong>₱${total.toFixed(2)}</strong></span>
                                    <span>Downpayment (50%): <strong style="color:#2563eb;">₱${(parseFloat(booking.downpayment_amount || (total * 0.5))).toFixed(2)} ${isApproved || payStatus.toLowerCase() === 'deposit paid' ? '(✓ Paid)' : '(Due)'}</strong></span>
                                    <span>Balance Due: <strong style="color:${isApproved ? '#16a34a' : '#b45309'};">₱${(parseFloat(booking.balance_amount !== undefined ? booking.balance_amount : (isApproved ? 0 : total * 0.5))).toFixed(2)} ${isApproved ? '(Settled)' : '(Pay at Arrival)'}</strong></span>
                                </div>
                            </div>
                        </div>

                        <div class="v-notice">
                            <strong>Official Resort Policies (Cavite Ordinance No. 166):</strong><br>
                            • Videoke curfew strictly <strong>10:00 PM only</strong>. Portable loudspeakers strictly prohibited.<br>
                            • Free gated parking available for guests (head-in parking only; overnight pass required).<br>
                            • Proper swimwear required in all pool areas. Same-day re-entry permitted with active wristband.
                        </div>

                        <div class="v-footer">
                            Coco Valley Richnez Waterpark Management • Tel: +63 917 123 4567 • Customer Support: info@cocovalley.ph
                        </div>
                    </div>
                </body>
                </html>
            `;

            let iframe = document.getElementById('cocoVoucherPrintFrame');
            if (iframe) iframe.remove();

            iframe = document.createElement('iframe');
            iframe.id = 'cocoVoucherPrintFrame';
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            iframe.style.zIndex = '-9999';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(html);
            doc.close();

            setTimeout(() => {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
                setTimeout(() => iframe.remove(), 2500);
            }, 250);
        },

        /**
         * Download official customer admission pass / booking voucher directly as a high-res PNG image
         * so customers can save it to their phone/computer without needing bond paper or a printer.
         */
        downloadVoucher(booking, options = {}) {
            const b = booking || {};
            const ref = String(b.booking_id || b.reference_code || 'CVR-RES-PASS').replace(/^#/, '');
            const qrRef = b.qr_code || b.qr_token || ref;
            const guestName = b.guest_name || b.customer_name || 'Valued Guest';
            const arrivalDate = b.arrival_date || 'Day Visit';
            const visitTime = b.visit_time || 'General Pass Hours';
            const amenity = b.amenity_type || 'Resort Admission Pass';
            const guestCount = b.guest_count || 1;
            const total = parseFloat(b.total_amount || 0);
            const status = String(b.status || 'Pending Payment');
            const payStatus = String(b.payment_status || 'Pending Payment');
            const payMethod = b.payment_method || 'GCash / Counter';

            const isPaid = status.toLowerCase() === 'approved' || status.toLowerCase() === 'confirmed' && payStatus.toLowerCase().includes('paid') && !payStatus.toLowerCase().includes('deposit') && !payStatus.toLowerCase().includes('downpayment');
            const isDeposit = payStatus.toLowerCase().includes('deposit') || payStatus.toLowerCase().includes('downpayment');
            const dpAmt = parseFloat(b.downpayment_amount !== undefined ? b.downpayment_amount : (total * 0.5));
            const balAmt = parseFloat(b.balance_amount !== undefined ? b.balance_amount : (isPaid ? 0 : Math.max(0, total - dpAmt)));

            const W = 880;
            const H = 1140;
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            const ctx = canvas.getContext('2d');

            function roundRect(ctx, x, y, w, h, r) {
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
            }

            // Outer Background
            ctx.fillStyle = '#f0f9ff';
            ctx.fillRect(0, 0, W, H);

            // Card Container
            roundRect(ctx, 28, 28, W - 56, H - 56, 24);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#0284c7';
            ctx.stroke();

            // Header Banner
            ctx.save();
            roundRect(ctx, 28, 28, W - 56, 150, 22);
            ctx.clip();
            const grad = ctx.createLinearGradient(28, 28, W - 28, 178);
            grad.addColorStop(0, '#0369a1');
            grad.addColorStop(1, '#0284c7');
            ctx.fillStyle = grad;
            ctx.fillRect(28, 28, W - 56, 150);
            ctx.restore();

            // Brand Title in Header
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
            ctx.fillText('COCO VALLEY RICHNEZ WATERPARK', 60, 82);
            ctx.fillStyle = '#bae6fd';
            ctx.font = '600 15px "Segoe UI", Arial, sans-serif';
            ctx.fillText('Official Digital Booking Pass & E-Voucher • Save to Phone for Gate Entry', 60, 112);
            ctx.fillStyle = '#e0f2fe';
            ctx.font = '13px "Segoe UI", Arial, sans-serif';
            ctx.fillText('315 Molino-Paliparan Road, Paliparan 3, Dasmariñas, Cavite • Hotline: 0929 221 4914', 60, 140);

            // Status Pill & Reference Top Row
            ctx.fillStyle = '#f8fafc';
            roundRect(ctx, 56, 200, W - 112, 82, 14);
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#cbd5e1';
            ctx.stroke();

            ctx.fillStyle = '#64748b';
            ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
            ctx.fillText('BOOKING REFERENCE CODE', 78, 228);
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 26px Consolas, Monaco, monospace';
            ctx.fillText('#' + ref, 78, 262);

            // Badge on Right
            const badgeText = isPaid ? 'FULLY PAID & CONFIRMED' : (isDeposit ? '50% DEPOSIT VERIFIED' : 'PENDING DOWNPAYMENT');
            const badgeBg = isPaid ? '#dcfce7' : (isDeposit ? '#dbeafe' : '#fef3c7');
            const badgeFg = isPaid ? '#166534' : (isDeposit ? '#1e40af' : '#92400e');
            ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
            const bw = ctx.measureText(badgeText).width + 36;
            roundRect(ctx, W - 78 - bw, 220, bw, 40, 20);
            ctx.fillStyle = badgeBg;
            ctx.fill();
            ctx.fillStyle = badgeFg;
            ctx.fillText(badgeText, W - 78 - bw + 18, 245);

            // Details Grid Box
            roundRect(ctx, 56, 302, W - 112, 260, 16);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#e2e8f0';
            ctx.stroke();

            const fields = [
                ['LEAD GUEST NAME', String(guestName), 80, 340],
                ['VISIT DATE & SHIFT', `${arrivalDate} (${visitTime})`, 460, 340],
                ['FACILITY / PACKAGE', String(amenity).slice(0, 38), 80, 415],
                ['NUMBER OF GUESTS', `${guestCount} Person(s)`, 460, 415],
                ['PAYMENT METHOD', String(payMethod), 80, 490],
                ['PAYMENT STATUS', String(payStatus), 460, 490]
            ];
            fields.forEach(([lbl, val, fx, fy]) => {
                ctx.fillStyle = '#64748b';
                ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
                ctx.fillText(lbl, fx, fy);
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
                ctx.fillText(val, fx, fy + 26);
            });

            // Financial Summary Bar
            roundRect(ctx, 56, 580, W - 112, 74, 14);
            ctx.fillStyle = '#eff6ff';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#bfdbfe';
            ctx.stroke();

            ctx.fillStyle = '#1e3a8a';
            ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
            ctx.fillText(`Total Package: ₱${total.toFixed(2)}`, 80, 623);
            ctx.fillStyle = '#4338ca';
            ctx.fillText(`50% Deposit: ₱${dpAmt.toFixed(2)}`, 340, 623);
            ctx.fillStyle = isPaid ? '#15803d' : '#b45309';
            ctx.fillText(`Balance at Gate: ₱${balAmt.toFixed(2)}`, 595, 623);

            // QR Code Section Box
            roundRect(ctx, 56, 674, W - 112, 310, 16);
            ctx.fillStyle = '#f8fafc';
            ctx.fill();
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = '#0284c7';
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#0369a1';
            ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('OFFICIAL DIGITAL GATE QR PASS (PRESENT ON PHONE AT ENTRANCE)', W / 2, 706);

            // Footer Policies
            ctx.textAlign = 'left';
            roundRect(ctx, 56, 1002, W - 112, 86, 12);
            ctx.fillStyle = '#fff1f2';
            ctx.fill();
            ctx.fillStyle = '#991b1b';
            ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
            ctx.fillText('RESORT REMINDERS (CAVITE ORDINANCE NO. 166):', 76, 1026);
            ctx.font = '12px "Segoe UI", Arial, sans-serif';
            ctx.fillText('• Videoke curfew is strictly 10:00 PM only. Overnight portable speakers are not allowed.', 76, 1046);
            ctx.fillText('• Paperless Pass: Simply show this downloaded image on your smartphone at the front desk.', 76, 1066);

            // Render QR SVG onto Canvas and Trigger Download
            const qrSvgStr = this.renderQRCodeSVG(qrRef, { size: 210 });
            const triggerSave = () => {
                ctx.textAlign = 'center';
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 20px Consolas, Monaco, monospace';
                ctx.fillText(ref, W / 2, 964);

                try {
                    const dataUrl = canvas.toDataURL('image/png');
                    const a = document.createElement('a');
                    a.href = dataUrl;
                    a.download = `CocoValley-Pass-${ref.replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => a.remove(), 300);
                } catch (e) {
                    console.error('Download pass error:', e);
                }
            };

            if (qrSvgStr) {
                const img = new Image();
                const svgBlob = new Blob([qrSvgStr], { type: 'image/svg+xml;charset=utf-8' });
                const url = URL.createObjectURL(svgBlob);
                img.onload = () => {
                    ctx.drawImage(img, (W - 210) / 2, 722, 210, 210);
                    URL.revokeObjectURL(url);
                    triggerSave();
                };
                img.onerror = () => {
                    URL.revokeObjectURL(url);
                    triggerSave();
                };
                img.src = url;
            } else {
                triggerSave();
            }
        }
    };

    window.CocoBarcode = CocoBarcode;
})(window);
