// ==UserScript==
// @name            mikupad screenshot
// @namespace       http://tampermonkey.net/
// @version         1.0.3
// @description     Render a selection of your story as a quote
// @include         *lmg-anon.github.io/mikupad/mikupad.html
// @include         *localhost:3000*
// @require         https://openuserjs.org/src/libs/sizzle/GM_config.js
// @require         https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.13/html-to-image.min.js
// @grant           GM_getValue
// @grant           GM_setValue
// @grant           GM.getValue
// @grant           GM.setValue
// @grant           GM_addStyle
// @grant           GM_xmlhttpRequest
// @grant           unsafeWindow
// @downloadURL     https://github.com/LordFoogThe4rd/mikupad-screenshot/raw/refs/heads/main/mikupad_screenshot.user.js
// ==/UserScript==

(function(){
    'use strict';
    
    // config
    let gmc = new GM_config({
        'id': 'ScreenshotConfig',
        'title': 'Screenshot Configuration',
        'fields': {
            'includeSessionName': {
                'label': 'Include Session Name',
                'type': 'checkbox',
                'default': true
            },
            'includeDate': {
                'label': 'Include Date',
                'type': 'checkbox',
                'default': true
            },
            'backgroundUrl': {
                'label': 'Background Image URL',
                'type': 'text',
                'default': ''
            },
            'backgroundColor': {
                'label': 'Background Color (CSS color)',
                'type': 'color',
                'default': '#121212'
            },
            'storyFont': {
                'label': 'Story Text Font',
                'type': 'text',
                'default': 'Open Sans'
            },
            'generalFont': {
                'label': 'General Text Font',
                'type': 'text',
                'default': 'Open Sans'
            },
            'fontWeight': {
                'label': 'Font Weight',
                'type': 'text',
                'default': '400'
            },
            'fontSize': {
                'label': 'Font Size (px)',
                'type': 'number',
                'default': 18
            },
            'lineHeight': {
                'label': 'Line Height (px)',
                'type': 'number',
                'default': 28
            },
            'fontColor': {
                'label': 'General Text Color (CSS color)',
                'type': 'color',
                'default': '#c0c0c0'
            },
            'aiTextColor': {
                'label': 'AI Text Color (CSS color)',
                'type': 'color',
                'default': '#eac055'
            },
            'modelAvatarUrl': {
                'label': 'Model Avatar URL (square preferred)',
                'type': 'text',
                'default': ''
            },
        },
        'events': {
            'init': onInit,
            'save': function () {
                const styleEl = document.getElementById('mikupad-screenshot-css');
                if (!styleEl) return;

                try {
                    const sheet = styleEl.sheet;
                    let rules = sheet.cssRules;
                    for (let i = 0; i < rules.length; i++) {
                        switch (rules[i].selectorText) {
                            case ".novel-excerpt-container":
                                rules[i].style.fontFamily = gmc.get('generalFont');
                                break
                            case ".novel-gold":
                                rules[i].style.color = gmc.get('aiTextColor');
                                break
                            case ".box-ai":
                                rules[i].style.backgroundColor = gmc.get('aiTextColor');
                                break
                            case ".box-user":
                                rules[i].style.backgroundColor = gmc.get('fontColor');
                                break
                        }
                    }
                }
                catch (error) {
                    console.error("Error while updating styles: ", error)
                }
            }
        }
    });

    function initializeUI(){
        const settingsReference = document.getElementById("prompt-area");
        if (!settingsReference) return;

        const settingsBtn = document.createElement("button");
        settingsBtn.className = "textAreaSettings";
        settingsBtn.style = "margin-top: 5em";
        settingsBtn.title = "Screenshot Settings";
        settingsBtn.innerHTML = `<svg stroke="currentColor" fill="currentColor" viewBox="0 0 16 16" height="1em" width="1em"><path d="M9.405 1.05c-.413-1.4-2.397-1.4-2.81 0l-.1.34a1.464 1.464 0 0 1-2.105.872l-.31-.17c-1.283-.698-2.686.705-1.987 1.987l.169.311c.446.82.023 1.841-.872 2.105l-.34.1c-1.4.413-1.4 2.397 0 2.81l.34.1a1.464 1.464 0 0 1 .872 2.105l-.17.31c-.698 1.283.705 2.686 1.987 1.987l.311-.169a1.464 1.464 0 0 1 2.105.872l.1.34c.413 1.4 2.397 1.4 2.81 0l.1-.34a1.464 1.464 0 0 1 2.105-.872l.31.17c1.283.698 2.686-.705 1.987-1.987l-.169-.311a1.464 1.464 0 0 1 .872-2.105l.34-.1c1.4-.413-1.4-2.397 0-2.81l-.34-.1a1.464 1.464 0 0 1-.872-2.105l.17-.31c.698-1.283-.705-2.686-1.987-1.987l-.311.169a1.464 1.464 0 0 1-2.105-.872l-.1-.34zM8 10.93a2.929 2.929 0 1 1 0-5.86 2.929 2.929 0 0 1 0 5.858z"></path></svg>`;
        settingsReference.insertAdjacentElement("beforebegin", settingsBtn);
        settingsBtn.onclick = () => gmc.open();

        const screenshotBtn = document.createElement("button");
        screenshotBtn.className = "textAreaSettings";
        screenshotBtn.style = "margin-top: 6.5em";
        screenshotBtn.title = "Take Screenshot";
        screenshotBtn.innerHTML = `<svg stroke="currentColor" fill="currentColor" viewBox="0 0 16 16" height="1em" width="1em"><path d="M10.5 8.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"/><path d="M2 4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1.172a2 2 0 0 1-1.414-.586l-.828-.828A2 2 0 0 0 9.172 2H6.828a2 2 0 0 0-1.414.586l-.828.828A2 2 0 0 1 3.172 4H2zm.5 2a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1zm9 2.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z"/></svg>`;
        settingsReference.insertAdjacentElement("beforebegin", screenshotBtn);
        screenshotBtn.onclick = takeScreenshot;

        // Inject the CSS needed for the screenshot layout
        const css = `
            #screenshot-staging-area {
                position: absolute;
                left: -9999px;
                top: 0;
            }
            .novel-excerpt-container {
                width: 800px;
                padding: 60px;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                font-family: ${gmc.get('generalFont')}, sans-serif;
            }
            .novel-gold { color: ${gmc.get('aiTextColor')}; }
            .novel-grey { color: #777777; }
            .novel-subtitle { font-size: 14px; font-weight: 700; text-transform: uppercase; margin-bottom: 5px; }
            .novel-title { font-size: 32px; font-weight: 700; margin: 0 0 10px 0; }
            .novel-date { font-size: 16px; margin-bottom: 40px; }
            .novel-body { line-height: 1.6; margin-bottom: 40px; white-space: pre-wrap; }
            .novel-footer { display: flex; justify-content: space-between; align-items: center; font-size: 14px; color: #777777; }
            .novel-legend { display: flex; gap: 20px; }
            .novel-legend-item { display: flex; align-items: center; }
            .novel-color-box { width: 12px; height: 12px; margin-right: 8px; }
            .box-ai { background-color: ${gmc.get('aiTextColor')}; }
            .box-user { background-color: ${gmc.get('fontColor')}; }
            .novel-footer-right { display: flex; align-items: center; }
            .novel-avatar { width: 30px; height: 30px; margin: 0 12px; object-fit: cover; background: #333; }
            .novel-model-name { font-weight: 700; }
        `;

        const style = document.createElement('style');
        style.id = 'mikupad-screenshot-css';
        style.textContent = css;
        document.head.appendChild(style);
    }

    function getPromptChunks() {
        const dom = document.getElementById('prompt-area');
        if (!dom) return null;

        for (const key in dom) {
            if (key.startsWith('__reactFiber$')) {
                let curr = dom[key];
                while (curr) {
                    let hook = curr.memoizedState;
                    while (hook) {
                        if (hook.memoizedState && Array.isArray(hook.memoizedState) && hook.memoizedState.length > 0) {
                            const item = hook.memoizedState[0];
                            if (item && typeof item === 'object' && 'type' in item && 'content' in item) {
                                return hook.memoizedState;
                            }
                        }
                        hook = hook.next;
                    }
                    curr = curr.return;
                }
            }
        }
        return null;
    }

    function toDataURL(url) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                responseType: "blob",
                onload: (response) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(response.response);
                },
                onerror: (err) => {
                    console.error("Failed to convert image to base64", err);
                    resolve(url);
                }
            });
        });
    }

    async function takeScreenshot(){

        const storyText = document.getSelection().toString();
        if(!storyText) {
            alert("Please select some text first!");
            return;
        }

        const promptChunks = getPromptChunks();
        let formattedStoryHTML = "";

        if (promptChunks) {
            const textArea = document.getElementById('prompt-area');
            const start = textArea.selectionStart;
            const end = textArea.selectionEnd;
            let currentPos = 0;

            for (const chunk of promptChunks) {
                const chunkLen = chunk.content.length;
                const chunkStart = currentPos;
                const chunkEnd = currentPos + chunkLen;

                const intersectStart = Math.max(chunkStart, start);
                const intersectEnd = Math.min(chunkEnd, end);

                if (intersectStart < intersectEnd) {
                    const textPart = chunk.content.substring(intersectStart - chunkStart, intersectEnd - chunkStart);
                    // Escape HTML to prevent injection since we are building HTML string
                    const escapedText = textPart.replace(/&/g, "&amp;")
                                                .replace(/</g, "&lt;")
                                                .replace(/>/g, "&gt;")
                                                .replace(/"/g, "&quot;")
                                                .replace(/'/g, "&#039;");
                    
                    if (chunk.type !== 'user') {
                        formattedStoryHTML += `<span class="novel-gold">${escapedText}</span>`;
                    } else {
                        formattedStoryHTML += escapedText;
                    }
                }
                currentPos += chunkLen;
            }
        } else {
            // Fallback if we can't find React state
            formattedStoryHTML = storyText.replace(/&/g, "&amp;")
                                          .replace(/</g, "&lt;")
                                          .replace(/>/g, "&gt;")
                                          .replace(/"/g, "&quot;")
                                          .replace(/'/g, "&#039;");
        }

        //variables
        const storyTitle = gmc.get('includeSessionName') ? (document.querySelector('.Session.selected')?.textContent?.trim() || 'Untitled') : 'Excerpt';
        const dateString = new Date().toISOString().split('T')[0];
        const modelName = document.querySelector('input[list="Model"]').value;

        let avatarUrl = gmc.get('modelAvatarUrl');
        if (avatarUrl) {
            avatarUrl = await toDataURL(avatarUrl);
        }
        const avatarHtml = avatarUrl ? `<img class="novel-avatar" src="${avatarUrl}" alt="">` : `<div class="novel-avatar"></div>`;

        let backgroundUrl = gmc.get('backgroundUrl');
        if (backgroundUrl) {
            backgroundUrl = await toDataURL(backgroundUrl);
        }

        // Create staging area
        let staging = document.getElementById('screenshot-staging-area');
        if (!staging) {
            staging = document.createElement('div');
            staging.id = 'screenshot-staging-area';
            document.body.appendChild(staging);
        }

        // Build HTML Structure
        const captureContainer = document.createElement('div');
        captureContainer.className = 'novel-excerpt-container';
        
        // Background logic
        if (backgroundUrl) {
            captureContainer.style.backgroundImage = `url(${backgroundUrl})`;
            captureContainer.style.backgroundSize = 'cover';
        } else {
            captureContainer.style.backgroundColor = gmc.get('backgroundColor');
        }

        captureContainer.innerHTML = `
            <header>
                ${gmc.get('includeSessionName') ? `<div class="novel-subtitle novel-gold">AN EXCERPT FROM</div>
                <h1 class="novel-title novel-gold">${storyTitle}</h1>` : ''}
                ${gmc.get('includeDate') ? `<div class="novel-date novel-grey">${dateString}</div>` : ''}
            </header>
            <div class="novel-body" style="
                font-family: ${gmc.get('storyFont')}, Arial, sans-serif;
                font-weight: ${gmc.get('fontWeight')};
                font-size: ${gmc.get('fontSize')}px;
                line-height: ${gmc.get('lineHeight')}px;
                color: ${gmc.get('fontColor')};
            ">${formattedStoryHTML}</div>
            <footer class="novel-footer">
                <div class="novel-legend">
                    <div class="novel-legend-item"><span class="novel-color-box box-ai"></span> AI</div>
                    <div class="novel-legend-item"><span class="novel-color-box box-user"></span> User</div>
                </div>
                <div class="novel-footer-right">
                    <span>Written alongside</span>
                    ${avatarHtml}
                    <span class="novel-model-name novel-gold">${modelName}</span>
                </div>
            </footer>
        `;

        staging.appendChild(captureContainer);


        // Render with html-to-image
        try {
            const dataUrl = await htmlToImage.toPng(captureContainer, {
                backgroundColor: null,
                pixelRatio: 2, // High quality
                skipFonts: true,
            });

            // Open in new tab
            const win = window.open();
            if (win) {
                win.document.write('<img src="' + dataUrl + '"/>');
                win.document.close();
            }
        } catch (err) {
            console.error("Screenshot failed:", err);
        } finally {
            staging.removeChild(captureContainer);
        }
    }

    // Run initialization
    function onInit() {
        const observer = new MutationObserver((mutations, obs) => {
            const promptArea = document.getElementById('prompt-area');
            if (promptArea) {
                initializeUI();
                obs.disconnect();
            }
        });

        if (document.getElementById('prompt-area')) {
            initializeUI();
        } else {
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    }
})();
