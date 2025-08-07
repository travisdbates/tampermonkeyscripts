// ==UserScript==
// @name         Okta FastPass Auto-Click
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Automatically click "Sign in with Okta FastPass" button on Okta login pages
// @author       You
// @match        https://okta.smartrent.com/*
// @match        https://*.okta.com/*
// @match        https://*.oktapreview.com/*
// @match        https://*.okta-emea.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Configuration
    const MAX_ATTEMPTS = 20; // Maximum number of attempts to find the button
    const RETRY_DELAY = 500; // Delay between attempts in milliseconds
    const CLICK_DELAY = 1000; // Delay before clicking the button in milliseconds

    let attempts = 0;

    function findAndClickFastPassButton() {
        attempts++;

        // Multiple selectors to find the FastPass button
        const selectors = [
            // Text-based selectors
            'a[data-se="button"]:contains("Sign in with Okta FastPass")',
            'button:contains("Sign in with Okta FastPass")',
            'a:contains("Sign in with Okta FastPass")',

            // Class-based selectors from the HTML
            '.okta-verify-container a[data-se="button"]',
            'a.link-button.link-button-icon',

            // More specific selectors
            'a[data-se="button"].button.link-button.link-button-icon',

            // Generic selectors for FastPass/Okta Verify
            'a:contains("FastPass")',
            'button:contains("FastPass")',
            'a:contains("Okta Verify")',
            'button:contains("Okta Verify")'
        ];

        let buttonFound = false;

        // Try each selector
        for (const selector of selectors) {
            try {
                let elements;

                // Handle :contains() pseudo-selector manually since it's not standard
                if (selector.includes(':contains(')) {
                    const baseSelector = selector.split(':contains(')[0];
                    const searchText = selector.match(/\:contains\(\"([^"]+)\"\)/)[1];
                    elements = document.querySelectorAll(baseSelector);
                    elements = Array.from(elements).filter(el =>
                                                           el.textContent.trim().includes(searchText)
                                                          );
                } else {
                    elements = document.querySelectorAll(selector);
                }

                if (elements.length > 0) {
                    const button = elements[0];
                    console.log('FastPass button found:', button);

                    // Add a small delay before clicking to ensure page is ready
                    setTimeout(() => {
                        button.click();
                        console.log('FastPass button clicked!');
                    }, CLICK_DELAY);

                    buttonFound = true;
                    break;
                }
            } catch (error) {
                console.log('Error with selector:', selector, error);
            }
        }

        // If button not found and we haven't exceeded max attempts, try again
        if (!buttonFound && attempts < MAX_ATTEMPTS) {
            console.log(`FastPass button not found, attempt ${attempts}/${MAX_ATTEMPTS}. Retrying...`);
            setTimeout(findAndClickFastPassButton, RETRY_DELAY);
        } else if (!buttonFound) {
            console.log('FastPass button not found after maximum attempts');
        }
    }

    // Function to check if this is an Okta login page
    function isOktaLoginPage() {
        return (
            document.title.toLowerCase().includes('sign in') ||
            document.title.toLowerCase().includes('login') ||
            document.querySelector('.okta-sign-in-header') ||
            document.querySelector('#okta-sign-in') ||
            document.querySelector('.auth-container') ||
            document.querySelector('.siw-main-view')
        );
    }

    // Start the process when page loads
    function initialize() {
        if (isOktaLoginPage()) {
            console.log('Okta login page detected, looking for FastPass button...');
            // Wait a bit for the page to fully load
            setTimeout(() => {
                findAndClickFastPassButton();
            }, 1000);
        }
    }

    // Run when page is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    // Also observe for dynamic content changes (in case the button loads later)
    const observer = new MutationObserver((mutations) => {
        if (attempts === 0) { // Only start if we haven't already started looking
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    // Check if any added nodes contain FastPass text
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            if (node.textContent && node.textContent.includes('FastPass')) {
                                console.log('FastPass content detected in dynamic content');
                                setTimeout(findAndClickFastPassButton, 500);
                                break;
                            }
                        }
                    }
                }
            });
        }
    });

    // Start observing
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

})();