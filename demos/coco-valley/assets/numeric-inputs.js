/**
 * CocoValley Richnez Waterpark — Global Numeric Input Validation & Restrictions
 *
 * Automatically guards all numeric input fields against:
 * 1. Invalid characters ('e', 'E', '+', '-', invalid symbols)
 * 2. Unintended negative values
 * 3. Out-of-bounds values exceeding min/max permitted limits
 * 4. Decimal precision on monetary amounts (maximum 2 decimal places)
 * 5. Accidental mouse wheel value changes on focused inputs
 */

(function () {
    'use strict';

    // Helper: Check if field is a reference code, phone number, OTP, or text identifier (NOT a mathematical number)
    function isIdentifierOrReferenceField(input) {
        if (!input) return false;
        if (input.dataset.type === 'reference' || input.dataset.noFormat === '1') return true;
        if (input.type === 'tel') return true;
        const nameOrId = ((input.name || '') + ' ' + (input.id || '') + ' ' + (input.className || '')).toLowerCase();
        return (
            nameOrId.includes('ref') ||
            nameOrId.includes('phone') ||
            nameOrId.includes('contact') ||
            nameOrId.includes('mobile') ||
            nameOrId.includes('code') ||
            nameOrId.includes('otp') ||
            nameOrId.includes('qr')
        );
    }

    // Helper: Determine if field represents an integer (guest count, capacity, quantities, stock)
    function isIntegerField(input) {
        if (!input || isIdentifierOrReferenceField(input)) return false;
        if (input.dataset.type === 'integer') return true;
        if (input.dataset.type === 'currency' || input.dataset.type === 'decimal') return false;
        if (input.getAttribute('step') === '1') return true;
        if (input.getAttribute('step') === '0.01' || input.getAttribute('step') === '0.1') return false;
        if (input.getAttribute('inputmode') === 'numeric') return true;
        if (input.getAttribute('inputmode') === 'decimal') return false;

        const nameOrId = ((input.name || '') + ' ' + (input.id || '') + ' ' + (input.className || '')).toLowerCase();
        if (nameOrId.includes('price') || nameOrId.includes('cost') || nameOrId.includes('amount') || 
            nameOrId.includes('total') || nameOrId.includes('cash') || nameOrId.includes('tender') || 
            nameOrId.includes('refund') || nameOrId.includes('rate') || nameOrId.includes('fee')) {
            return false;
        }

        if (nameOrId.includes('guest') || nameOrId.includes('pax') || nameOrId.includes('cap') || 
            nameOrId.includes('qty') || nameOrId.includes('quantity') || nameOrId.includes('stock') || 
            nameOrId.includes('days') || nameOrId.includes('count')) {
            return true;
        }

        return false;
    }

    // Helper: Determine if field represents a monetary / currency / decimal value
    function isDecimalField(input) {
        if (!input || isIdentifierOrReferenceField(input)) return false;
        if (input.dataset.type === 'currency' || input.dataset.type === 'decimal') return true;
        if (input.getAttribute('step') === '0.01' || input.getAttribute('step') === '0.1') return true;
        if (input.getAttribute('inputmode') === 'decimal') return true;

        const nameOrId = ((input.name || '') + ' ' + (input.id || '') + ' ' + (input.className || '')).toLowerCase();
        return (
            nameOrId.includes('price') || nameOrId.includes('cost') || nameOrId.includes('amount') || 
            nameOrId.includes('total') || nameOrId.includes('cash') || nameOrId.includes('tender') || 
            nameOrId.includes('refund') || nameOrId.includes('rate') || nameOrId.includes('fee') ||
            nameOrId.includes('tax')
        );
    }

    // Check if input is any numeric input field
    function isNumericInput(input) {
        if (!input || input.tagName !== 'INPUT' || isIdentifierOrReferenceField(input)) return false;
        if (input.type === 'number') return true;
        if (input.dataset.type === 'integer' || input.dataset.type === 'currency' || input.dataset.type === 'decimal') return true;
        if (input.getAttribute('inputmode') === 'numeric' || input.getAttribute('inputmode') === 'decimal') return true;
        return false;
    }

    // Keyboard Event Handler: Block prohibited characters
    document.addEventListener('keydown', function (e) {
        const input = e.target;
        if (!isNumericInput(input)) return;

        // Allow navigation, deletion, clipboard shortcuts
        if (
            e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Tab' || 
            e.key === 'Enter' || e.key === 'Escape' || 
            e.key === 'ArrowLeft' || e.key === 'ArrowRight' || 
            e.key === 'ArrowUp' || e.key === 'ArrowDown' || 
            e.key === 'Home' || e.key === 'End' ||
            e.ctrlKey || e.metaKey
        ) {
            return;
        }

        const isInt = isIntegerField(input);
        const isDec = isDecimalField(input);

        // Strictly block exponential notation 'e' and 'E' on all numeric inputs
        if (e.key === 'e' || e.key === 'E') {
            e.preventDefault();
            return;
        }

        // Block '+' and '-' signs if min >= 0 or default non-negative
        const minAttr = input.getAttribute('min');
        const minVal = (minAttr !== null && minAttr !== '') ? parseFloat(minAttr) : 0;
        if (minVal >= 0 && (e.key === '-' || e.key === '+')) {
            e.preventDefault();
            return;
        }

        // For integer fields: strictly block decimal point '.' and any non-digit
        if (isInt) {
            if (e.key === '.' || e.key === ',') {
                e.preventDefault();
                return;
            }
            if (!/^\d$/.test(e.key)) {
                e.preventDefault();
                return;
            }
        }

        // For monetary / decimal fields: permit exactly one '.' and limit to 2 decimal places
        if (isDec) {
            if (e.key === '.') {
                if (input.value.includes('.')) {
                    // If selection covers the existing dot, permit replacement
                    const selStart = input.selectionStart;
                    const selEnd = input.selectionEnd;
                    if (selStart !== null && selEnd !== null) {
                        const selectedText = input.value.substring(selStart, selEnd);
                        if (!selectedText.includes('.')) {
                            e.preventDefault();
                            return;
                        }
                    } else {
                        e.preventDefault();
                        return;
                    }
                }
                return;
            }

            if (!/^\d$/.test(e.key)) {
                e.preventDefault();
                return;
            }

            // Check if cursor is after decimal point and already has 2 decimals
            const dotIdx = input.value.indexOf('.');
            if (dotIdx !== -1) {
                const selStart = input.selectionStart;
                const selEnd = input.selectionEnd;
                const isReplacing = (selStart !== null && selEnd !== null && selStart !== selEnd);
                if (selStart !== null && selStart > dotIdx && !isReplacing) {
                    const decimalPart = input.value.substring(dotIdx + 1);
                    if (decimalPart.length >= 2) {
                        e.preventDefault();
                        return;
                    }
                }
            }
        }
    }, true);

    // Paste Event Handler: Sanitize clipboard text
    document.addEventListener('paste', function (e) {
        const input = e.target;
        if (!isNumericInput(input)) return;

        const pasteData = (e.clipboardData || window.clipboardData).getData('text');
        if (!pasteData) return;

        const isInt = isIntegerField(input);
        const isDec = isDecimalField(input);

        if (isInt) {
            // Only allow digits
            if (!/^\d+$/.test(pasteData.trim())) {
                e.preventDefault();
                const sanitized = pasteData.replace(/\D/g, '');
                if (sanitized) {
                    document.execCommand('insertText', false, sanitized);
                }
            }
        } else if (isDec) {
            // Allow numbers with max 2 decimals
            const clean = pasteData.trim().replace(/[^0-9.]/g, '');
            const parts = clean.split('.');
            let valid = parts[0] || '0';
            if (parts.length > 1) {
                valid += '.' + parts.slice(1).join('').substring(0, 2);
            }
            if (clean !== pasteData) {
                e.preventDefault();
                document.execCommand('insertText', false, valid);
            }
        }
    }, true);

    // Input / Change Event Handler: Clamp bounds and format
    document.addEventListener('input', function (e) {
        const input = e.target;
        if (!isNumericInput(input)) return;

        // If integer, strip any stray decimal or non-digit
        if (isIntegerField(input) && input.value !== '') {
            if (input.value.includes('.')) {
                input.value = input.value.split('.')[0];
            }
        }

        // Clamp min / max if strictly defined
        validateAndClampLimits(input, false);
    }, true);

    document.addEventListener('blur', function (e) {
        const input = e.target;
        if (!isNumericInput(input)) return;
        validateAndClampLimits(input, true);
    }, true);

    // Function to enforce min, max, and decimal formatting on blur/change
    function validateAndClampLimits(input, isBlur) {
        if (input.value === '') return;

        const rawVal = parseFloat(input.value);
        if (isNaN(rawVal)) {
            if (isBlur) input.value = '';
            return;
        }

        const minAttr = input.getAttribute('min');
        const maxAttr = input.getAttribute('max');

        let clampedVal = rawVal;
        let clamped = false;

        if (minAttr !== null && minAttr !== '') {
            const minVal = parseFloat(minAttr);
            if (!isNaN(minVal) && clampedVal < minVal) {
                if (isBlur) {
                    clampedVal = minVal;
                    clamped = true;
                }
            }
        }

        if (maxAttr !== null && maxAttr !== '') {
            const maxVal = parseFloat(maxAttr);
            if (!isNaN(maxVal) && clampedVal > maxVal) {
                clampedVal = maxVal;
                clamped = true;
            }
        }

        if (clamped) {
            input.value = clampedVal;
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // Format decimal places on blur for monetary inputs
        if (isBlur && isDecimalField(input) && input.value !== '') {
            const num = parseFloat(input.value);
            if (!isNaN(num)) {
                input.value = num.toFixed(2);
            }
        }
    }

    // Disable mouse wheel value modification on focused number inputs
    document.addEventListener('wheel', function (e) {
        if (document.activeElement && isNumericInput(document.activeElement)) {
            e.preventDefault();
        }
    }, { passive: false });

    // Initialize HTML attributes for existing inputs on DOM Ready
    function setupNumericAttributes() {
        document.querySelectorAll('input[type="number"], input[data-type="integer"], input[data-type="currency"]').forEach(input => {
            if (isIntegerField(input)) {
                if (!input.hasAttribute('step')) input.setAttribute('step', '1');
                if (!input.hasAttribute('inputmode')) input.setAttribute('inputmode', 'numeric');
                if (!input.hasAttribute('min')) input.setAttribute('min', '0');
            } else if (isDecimalField(input)) {
                if (!input.hasAttribute('step')) input.setAttribute('step', '0.01');
                if (!input.hasAttribute('inputmode')) input.setAttribute('inputmode', 'decimal');
                if (!input.hasAttribute('min')) input.setAttribute('min', '0');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupNumericAttributes);
    } else {
        setupNumericAttributes();
    }

    // Expose validator helper to window
    window.CocoNumericValidator = {
        isIntegerField,
        isDecimalField,
        validateAndClampLimits,
        setupNumericAttributes
    };
})();
