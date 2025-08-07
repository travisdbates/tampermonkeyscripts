// ==UserScript==
// @name         Simple AWS SSO Auto-Clicker
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Auto-click confirmation buttons in AWS SSO flow
// @author       You
// @match        https://*.awsapps.com/*
// @match        https://d-*.awsapps.com/*
// @match        https://*.sso.*.amazonaws.com/*
// @match        https://portal.sso.*.amazonaws.com/*
// @grant        none
// @run-at       document-end
// ==/UserScript==
(function() {
    'use strict';
    // Configuration
    const CONFIG = {
        // Delay before auto-clicking (in milliseconds)
        DELAY_MS: 2000,
        // Debug logging
        DEBUG: true
    };
    function log(message) {
        if (CONFIG.DEBUG) {
            console.log(`[AWS SSO Auto-Clicker] ${message}`);
        }
    }
    function clickConfirmButton() {
        // Specific selectors for AWS SSO flow
        const buttonSelectors = [
            // Page 1: Initial authorization page
            '#cli_verification_btn', // "Confirm and continue" button
            'button[data-analytics="accept-user-code"]', // Alternative selector for confirm
            // Page 2: Consent/Allow access page
            'button[data-testid="allow-access-button"]', // "Allow" button
            'button[data-analytics="consent-allow-access"]', // Alternative selector for allow
            // Fallback selectors
            'button:contains("Confirm and continue")', // Text-based matching
            'button:contains("Allow")', // Allow button text
            'button:contains("Confirm")', // Generic confirm
            'button:contains("Continue")', // Generic continue
            'button[type="submit"]', // Generic submit button
            '.awsui_button_vjswe_1379u_157.awsui_variant-primary_vjswe_1379u_230' // AWS UI primary button
        ];
        for (const selector of buttonSelectors) {
            let button;
            if (selector.includes(':contains')) {
                // Handle text-based selectors manually since CSS doesn't support :contains
                const text = selector.match(/\("([^"]+)"\)/)[1];
                const buttons = Array.from(document.querySelectorAll('button, input[type="submit"]'));
                button = buttons.find(btn => btn.textContent.trim().includes(text));
            } else {
                button = document.querySelector(selector);
            }
            if (button && button.offsetParent !== null) { // Check if button is visible
                log(`Found confirmation button: ${selector}`);
                log(`Button text: "${button.textContent.trim()}"`);
                // Add visual feedback
                button.style.border = '3px solid #ff9900';
                button.style.boxShadow = '0 0 10px #ff9900';
                setTimeout(() => {
                    log('Clicking confirmation button...');
                    button.click();
                }, CONFIG.DELAY_MS);
                return true;
            }
        }
        return false;
    }
    function showStatusIndicator(message, color = '#ff9900') {
        const indicator = document.createElement('div');
        indicator.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: #232f3e;
            color: ${color};
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 13px;
            font-family: Arial, sans-serif;
            z-index: 10000;
            border: 2px solid ${color};
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        `;
        indicator.textContent = message;
        document.body.appendChild(indicator);
        // Remove after 4 seconds
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.parentNode.removeChild(indicator);
            }
        }, 4000);
    }
    function handleSuccessPage() {
        log('Detected success page - will auto-close window');
        showStatusIndicator('Request approved! Closing window...', '#00d400');
        setTimeout(() => {
            log('Closing window...');
            window.close();
        }, 3000); // Wait 3 seconds before closing
    }
    function init() {
        log(`Script loaded on: ${window.location.href}`);
        // Detect which page we're on
        let pageType = 'unknown';
        if (document.querySelector('#cli_verification_btn') || document.querySelector('#user-code')) {
            pageType = 'authorization';
        } else if (document.querySelector('button[data-testid="allow-access-button"]') || document.body.innerHTML.includes('Allow access to your data')) {
            pageType = 'consent';
        } else if (document.body.innerHTML.includes('Request approved') || document.body.innerHTML.includes('You can close this window')) {
            pageType = 'success';
            handleSuccessPage();
            return; // Exit early, no need to look for buttons
        }
        showStatusIndicator(`AWS SSO Auto-Clicker Active (${pageType} page)`);
        // Wait for page to fully load
        setTimeout(() => {
            const found = clickConfirmButton();
            if (!found) {
                log('No confirmation button found, will monitor for dynamic content...');
                // Set up observer for dynamically loaded content
                const observer = new MutationObserver((mutations) => {
                    // Check for success page that might load dynamically
                    if (document.body.innerHTML.includes('Request approved')) {
                        log('Success page detected via mutation observer');
                        observer.disconnect();
                        handleSuccessPage();
                        return;
                    }
                    // Throttle the checks to avoid excessive processing
                    clearTimeout(observer.timeout);
                    observer.timeout = setTimeout(() => {
                        if (clickConfirmButton()) {
                            observer.disconnect();
                        }
                    }, 500);
                });
                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
                // Stop observing after 30 seconds to avoid infinite monitoring
                setTimeout(() => {
                    observer.disconnect();
                    log('Stopped monitoring for confirmation buttons');
                }, 30000);
            }
        }, 500);
    }
    // Handle different loading states
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    // Also handle URL changes for single-page applications
    let lastUrl = location.href;
    new MutationObserver(() => {
        const url = location.href;
        if (url !== lastUrl) {
            lastUrl = url;
            log('URL changed, re-checking for confirmation buttons...');
            setTimeout(init, 1500);
        }
    }).observe(document, { subtree: true, childList: true });
})();