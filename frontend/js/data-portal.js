/**
 * Mini Game Arcade - Local Browser Data Inspector
 * Manages client-side localStorage gameplay records and demo contact drafts.
 * NOTE: Client-side JavaScript cannot enforce owner authentication.
 * Always enforce authentication server-side when persisting shared data.
 */

(function () {
  'use strict';

  let clickCount = 0;
  let clickTimer = null;

  function initLocalDataInspector() {
    const modal = document.createElement('div');
    modal.className = 'data-modal-overlay';
    modal.id = 'local-data-inspector';

    modal.innerHTML = `
      <div class="data-modal-card">
        <div class="data-modal-header">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(79,70,229,0.12); color:var(--primary); font-size:0.75rem; font-weight:800; padding:2px 8px; border-radius:999px; margin-bottom:6px;">
              LOCAL BROWSER STORAGE
            </div>
            <h3 class="data-modal-title">Mini Game Arcade Data Manager</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">
              Export or reset records stored locally in your own browser (localStorage only).
            </p>
          </div>
          <button id="btn-close-data-modal" style="background:none; border:none; font-size:1.4rem; color:var(--text-dim); cursor:pointer;">✕</button>
        </div>

        <div>
          <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 0.5rem;">Export Your Local Records</h4>
          <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 0.75rem;">
            Download or clear the gameplay and inquiry entries saved on this device:
          </p>
          <div class="data-export-buttons">
            <button id="btn-export-json" class="btn btn-primary btn-sm">Download Local JSON</button>
            <button id="btn-export-csv" class="btn btn-secondary btn-sm">Export Local CSV</button>
            <button id="btn-clear-db" class="btn btn-secondary btn-sm" style="color: #E11D48;">Reset Local Data</button>
          </div>
        </div>

        <div style="margin-top: 1.5rem; border-top: 1px solid var(--border-color); padding-top: 1rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--text-main);">Local Contact Drafts (<span id="contact-count">0</span>)</h4>
            <button id="btn-refresh-contacts" style="background:none; border:none; color:var(--primary); font-size:0.8rem; font-weight:700; cursor:pointer;">↻ Refresh</button>
          </div>
          <div class="contacts-preview-list" id="contacts-preview-list">
            <p style="font-size: 0.85rem; color: var(--text-dim);">No messages recorded in this browser yet.</p>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const btnClose = modal.querySelector('#btn-close-data-modal');
    const btnExportJSON = modal.querySelector('#btn-export-json');
    const btnExportCSV = modal.querySelector('#btn-export-csv');
    const btnClearDB = modal.querySelector('#btn-clear-db');
    const btnRefresh = modal.querySelector('#btn-refresh-contacts');
    const contactsListEl = modal.querySelector('#contacts-preview-list');
    const contactCountEl = modal.querySelector('#contact-count');

    function refreshContactsList() {
      if (!window.arcadeDB) return;
      const contacts = window.arcadeDB.getContacts();
      contactCountEl.textContent = String(contacts.length);
      contactsListEl.textContent = '';

      if (contacts.length === 0) {
        const empty = document.createElement('p');
        empty.style.cssText = 'font-size: 0.85rem; color: var(--text-dim); padding:1rem; text-align:center;';
        empty.textContent = 'No messages saved in this browser yet.';
        contactsListEl.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      contacts.forEach((c) => {
        const card = document.createElement('div');
        card.className = 'contact-item-card';

        const header = document.createElement('div');
        header.style.cssText = 'display:flex; justify-content:space-between; margin-bottom:4px;';
        const nameEl = document.createElement('strong');
        nameEl.style.color = 'var(--text-main)';
        nameEl.textContent = c.name || '';
        const tsEl = document.createElement('span');
        tsEl.style.cssText = 'font-size:0.75rem; color:var(--text-dim);';
        tsEl.textContent = new Date(c.timestamp).toLocaleString();
        header.append(nameEl, tsEl);

        const metaEl = document.createElement('div');
        metaEl.style.cssText = 'font-size:0.8rem; color:var(--primary); margin-bottom:4px;';
        metaEl.textContent = `${c.email || ''} • Topic: ${c.topic || 'General'}`;

        const msgEl = document.createElement('div');
        msgEl.style.cssText = 'color:var(--text-muted); font-size:0.85rem; white-space:pre-wrap; background:rgba(0,0,0,0.03); padding:6px 8px; border-radius:6px;';
        msgEl.textContent = c.message || '';

        card.append(header, metaEl, msgEl);
        frag.appendChild(card);
      });
      contactsListEl.appendChild(frag);
    }

    function openLocalInspector() {
      refreshContactsList();
      modal.classList.add('open');
      if (window.soundManager) window.soundManager.playMatch();
    }

    btnClose.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    btnRefresh.addEventListener('click', refreshContactsList);
    btnExportJSON.addEventListener('click', () => {
      if (window.arcadeDB) window.arcadeDB.exportAllAsJSON();
    });
    btnExportCSV.addEventListener('click', () => {
      if (window.arcadeDB) window.arcadeDB.exportContactsCSV();
    });
    btnClearDB.addEventListener('click', () => {
      if (window.arcadeDB) window.arcadeDB.clearAllData();
      refreshContactsList();
    });

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        openLocalInspector();
      }
    });

    document.querySelectorAll('.footer-bottom p').forEach((el) => {
      el.addEventListener('click', () => {
        clickCount++;
        clearTimeout(clickTimer);
        clickTimer = setTimeout(() => { clickCount = 0; }, 2000);
        if (clickCount >= 5) {
          clickCount = 0;
          openLocalInspector();
        }
      });
    });
  }

  window.addEventListener('DOMContentLoaded', initLocalDataInspector);
})();
