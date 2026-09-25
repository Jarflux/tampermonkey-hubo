// ==UserScript==
// @name         Azure Boards - Release Copy Button
// @namespace    https://tampermonkey.net/
// @version      1.5
// @author       Ben Oeyen
// @description  Azure Boards - Copy the release version and link to release pipeline to clipboard
// @match        https://dev.azure.com/hubo-be/Development/_build*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=https://az-icons.com/
// @downloadURL  https://github.com/Jarflux/tampermonkey-hubo/raw/master/azure-boards-release-buttons.js
// @updateURL    https://github.com/Jarflux/tampermonkey-hubo/raw/master/azure-boards-release-buttons.js
// @grant        GM_setClipboard
// @grant        GM_addStyle
// ==/UserScript==

(function () {
    'use strict';

    function getBuildVersionInfo(row) {
        const runLink = row.querySelector('td[data-column-index="0"] a.bolt-table-link');
        const title = runLink.textContent.trim();
        const href = runLink.href;
        const match = title.match(/^#.+?_(.+)\.(.+)$/);
        const version = match[1];

        console.log("Version Found:" + version );
        return {
            version,
            title,
            href
        };
    }

    function processRow(row) {
        if (row.dataset.copyButtonAdded) return;
        if (!row.matches('tr.bolt-table-row')) {
            return;
        }
        const info = getBuildVersionInfo(row);
        row.dataset.copyButtonAdded = 'true';

        if (!isVersionAReleaseVersion(info.version)) {
            return;
        }

        const cellContainingActions = row.getElementsByClassName('bolt-table-two-line-cell-item flex-row scroll-hidden')[0];
        cellContainingActions.appendChild(createCopyButton(info));
    }

    function createCopyButton(info) {
        const button = document.createElement('button');
        button.className = 'bolt-button bolt-icon-button enabled primary';
        button.style.marginLeft = '8px';
        button.style.height = '25px';
        button.style.display = 'inline-flex';
        button.style.alignItems = 'center';

        button.innerHTML = `<span class="fluent-icons-enabled">
                    <span class="left-icon flex-noshrink fabric-icon ms-Icon--Copy medium"></span>
                </span>
                <span class="bolt-button-text body-m">Copy Wiki Release</span>`;

        button.addEventListener('click', (e) => {
            e.stopPropagation();

            const textToCopy = `${info.version} | [${info.title}](${info.href})`;

            navigator.clipboard.writeText(textToCopy).then(() => {
                const textSpan = button.querySelector('.bolt-button-text');
                textSpan.textContent = 'Copied!';
                setTimeout(() => {
                    textSpan.textContent = 'Copy Wiki Release';
                }, 1500);
            });
        });
        return button
    }

    function isVersionAReleaseVersion(version){
        if(version.includes('-snapshot') || version.includes('-SNAPSHOT')){
            return false;
        }
        if( version.includes('-rc') || version.includes('release')){
            return true;
        }
        if(version.endsWith('.0')){
            return false
        }
        return true;
    }

    function isDeployPipelinesView() {
        const breadcrumb = document.querySelector('.bolt-breadcrumb[aria-label="Breadcrumb Item"]');

        if (!breadcrumb) {
            return false;
        }

        return breadcrumb.textContent.includes('1_Deploy');
    }

    function addButtons() {
        if(isDeployPipelinesView()){
            const rows = document.querySelectorAll('tr.bolt-table-row');
            rows.forEach(processRow);
        }else{
            console.log("Not showing release copy buttons as this page is not a deploy pipeline")
        }
    }

    const observer = new MutationObserver(() => addButtons());
    observer.observe(document.body, { childList: true, subtree: true });

    addButtons();
})();