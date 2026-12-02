  /* ==========================================================================
     MODULE: PEN APP — Penalties Analyzer coordinator
     ========================================================================== */
  const PenApp = (() => {
    function init() {
      // main tabs
      document.querySelectorAll('.pen-main-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          PenUIManager.showMainPanel(btn.getAttribute('data-main'));
        });
      });
  
      // single / multi mode
      document.querySelectorAll('.mode-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          PenUIManager.showMode(btn.getAttribute('data-mode'));
        });
      });
  
      // single form
      const form = document.getElementById('manualForm');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          runManual();
        });
      }
      document.getElementById('btnManualCalc')?.addEventListener('click', runManual);
      document.getElementById('btnManualClear')?.addEventListener('click', () => {
        form?.reset();
        PenUIManager.renderManualResult(null);
        const prev = document.getElementById('ratePreview');
        if (prev) prev.textContent = 'Enter route to preview matched rate';
      });
  
      // live rate preview on single form
      ['inputRoute', 'inputSupplier', 'inputForceBack'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', previewRate);
        document.getElementById(id)?.addEventListener('input', previewRate);
      });
  
      // multi paste
      document.getElementById('btnMultiCalc')?.addEventListener('click', runMulti);
      document.getElementById('btnMultiClear')?.addEventListener('click', () => {
        const ta = document.getElementById('multiPasteArea');
        if (ta) ta.value = '';
        PenUIManager.renderMultiResults([]);
      });
      document.getElementById('btnCloseDetail')?.addEventListener('click', () => PenUIManager.closeMultiDetail());
      document.getElementById('btnMultiExport')?.addEventListener('click', () => PenUIManager.exportResults(true));
  
      // rate search
      const searchInput = document.getElementById('rateSearchInput');
      document.getElementById('btnRateSearch')?.addEventListener('click', () => {
        PenUIManager.renderRateSearch(searchInput?.value);
      });
      document.getElementById('btnClearSearch')?.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        PenUIManager.renderRateSearch('');
      });
      searchInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          PenUIManager.renderRateSearch(searchInput.value);
        }
      });
      // optional: live search after short pause
      let searchTimer = null;
      searchInput?.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          if (searchInput.value.trim().length >= 2) {
            PenUIManager.renderRateSearch(searchInput.value);
          } else if (!searchInput.value.trim()) {
            PenUIManager.renderRateSearch('');
          }
        }, 280);
      });
  
      // upload
      const dropZone = document.getElementById('dropZone');
      const fileInput = document.getElementById('fileInput');
      if (dropZone && fileInput) {
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropZone.classList.remove('dragover');
          if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
        });
        fileInput.addEventListener('change', () => {
          if (fileInput.files.length) handleFile(fileInput.files[0]);
        });
      }
  
      document.getElementById('btnExport')?.addEventListener('click', () => PenUIManager.exportResults(false));

      // Date filter
      document.querySelectorAll('.df-mode').forEach(btn => {
        btn.addEventListener('click', () => {
          PenUIManager.setDfMode(btn.getAttribute('data-df'));
        });
      });
      document.getElementById('btnApplyDateFilter')?.addEventListener('click', () => PenUIManager.applyDateFilter());
      document.getElementById('btnClearDateFilter')?.addEventListener('click', () => PenUIManager.clearDateFilter());

      // Rules help popover (?)
      document.getElementById('btnRulesHelp')?.addEventListener('click', (e) => {
        e.stopPropagation();
        PenUIManager.toggleRulesPopover();
      });
      document.getElementById('btnCloseRules')?.addEventListener('click', () => PenUIManager.toggleRulesPopover(false));
      document.addEventListener('click', (e) => {
        const pop = document.getElementById('rulesPopover');
        const btn = document.getElementById('btnRulesHelp');
        if (!pop || pop.classList.contains('hidden')) return;
        if (pop.contains(e.target) || btn?.contains(e.target)) return;
        PenUIManager.toggleRulesPopover(false);
      });
  
      // Hub side panel + money.gif transition
      (function setupHubNav() {
        const menuBtn = document.getElementById('btnHubMenu');
        const panel = document.getElementById('hubSidePanel');
        const backdrop = document.getElementById('hubBackdrop');
        const closeBtn = document.getElementById('btnHubClose');
        const overlay = document.getElementById('hubTransition');
        const gif = document.getElementById('hubTxGif');
        const label = document.getElementById('hubTxLabel');
        const skip = document.getElementById('hubTxSkip');
        if (!menuBtn || !panel || !overlay) return;

        const DURATION_MS = 4500;
        let timer = null;
        let going = false;
        let pendingUrl = '';

        function openPanel() {
          panel.classList.add('open');
          panel.setAttribute('aria-hidden', 'false');
          backdrop?.classList.add('show');
          menuBtn.classList.add('open');
        }
        function closePanel() {
          panel.classList.remove('open');
          panel.setAttribute('aria-hidden', 'true');
          backdrop?.classList.remove('show');
          menuBtn.classList.remove('open');
        }
        function goNow() {
          if (going || !pendingUrl) return;
          going = true;
          if (timer) { clearTimeout(timer); timer = null; }
          window.location.href = pendingUrl;
        }
        function playTransition(url, name) {
          pendingUrl = url;
          going = false;
          if (timer) { clearTimeout(timer); timer = null; }
          closePanel();
          if (label) label.textContent = 'Going to ' + (name || 'hub') + '…';
          if (gif) {
            // restart gif
            const base = 'money.gif';
            gif.src = base + '?t=' + Date.now();
          }
          overlay.classList.add('show');
          overlay.setAttribute('aria-hidden', 'false');
          timer = setTimeout(goNow, DURATION_MS);
        }

        menuBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (panel.classList.contains('open')) closePanel();
          else openPanel();
        });
        closeBtn?.addEventListener('click', closePanel);
        backdrop?.addEventListener('click', closePanel);

        document.querySelectorAll('.hub-nav-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const url = btn.getAttribute('data-hub-url');
            const name = btn.getAttribute('data-hub-name') || 'hub';
            if (!url) return;
            playTransition(url, name);
          });
        });
        skip?.addEventListener('click', goNow);
      })();

      // Floating calculator — pad, keyboard, drag, advance rate lookup
      (function setupFloatCalc() {
        const shell = document.getElementById('floatCalc');
        const header = document.getElementById('fcHeader');
        const toggle = document.getElementById('fcToggle');
        const advBtn = document.getElementById('fcAdvance');
        const advPanel = document.getElementById('fcAdvancePanel');
        const display = document.getElementById('fcDisplay');
        const exprEl = document.getElementById('fcExpr');
        const getRateBtn = document.getElementById('fcGetRate');
        if (!shell || !display) return;

        let current = '0';
        let previous = null;
        let operator = null;
        let fresh = true;

        function fmt(n) {
          if (n == null || isNaN(n)) return 'Error';
          if (Math.abs(n) >= 1e10 || (Math.abs(n) > 0 && Math.abs(n) < 1e-6)) return n.toExponential(6);
          return String(Math.round(n * 1e10) / 1e10);
        }
        function render() {
          display.value = current;
          if (exprEl) {
            if (previous != null && operator) {
              const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[operator] || operator;
              exprEl.textContent = fmt(previous) + ' ' + sym + (fresh ? '' : ' ' + current);
            } else if (!exprEl.dataset.sticky) {
              exprEl.textContent = '';
            }
          }
        }
        function setSticky(msg) {
          if (!exprEl) return;
          exprEl.dataset.sticky = '1';
          exprEl.textContent = msg || '';
          setTimeout(() => { delete exprEl.dataset.sticky; }, 1500);
        }
        function inputDigit(d) {
          if (fresh) { current = d; fresh = false; }
          else {
            if (current === '0' && d !== '.') current = d;
            else current += d;
          }
          render();
        }
        function inputDot() {
          if (fresh) { current = '0.'; fresh = false; }
          else if (!current.includes('.')) current += '.';
          render();
        }
        function setOp(op) {
          const n = parseFloat(current);
          if (previous != null && operator && !fresh) {
            previous = compute(previous, operator, n);
            current = fmt(previous);
          } else {
            previous = isNaN(n) ? 0 : n;
          }
          operator = op;
          fresh = true;
          render();
        }
        function compute(a, op, b) {
          if (op === '+') return a + b;
          if (op === '-') return a - b;
          if (op === '*') return a * b;
          if (op === '/') return b === 0 ? NaN : a / b;
          return b;
        }
        function equals() {
          if (operator == null || previous == null) return;
          const n = parseFloat(current);
          const r = compute(previous, operator, n);
          if (exprEl) {
            const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[operator] || operator;
            exprEl.textContent = fmt(previous) + ' ' + sym + ' ' + fmt(n) + ' =';
            delete exprEl.dataset.sticky;
          }
          current = fmt(r);
          previous = null;
          operator = null;
          fresh = true;
          render();
        }
        function clearAll() {
          current = '0'; previous = null; operator = null; fresh = true;
          if (exprEl) { exprEl.textContent = ''; delete exprEl.dataset.sticky; }
          render();
        }
        function backspace() {
          if (fresh) return;
          current = current.length <= 1 ? '0' : current.slice(0, -1);
          if (current === '-' || current === '') current = '0';
          render();
        }
        function applyPct(p, label) {
          const n = parseFloat(current);
          if (isNaN(n)) return;
          const r = Math.round(n * p * 100) / 100;
          if (exprEl) { exprEl.textContent = label; delete exprEl.dataset.sticky; }
          current = fmt(r);
          previous = null; operator = null; fresh = true;
          render();
        }
        function copyResult() {
          const t = current;
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).catch(() => {});
          else { display.select(); try { document.execCommand('copy'); } catch (e) {} }
          setSticky('Copied');
        }
        function sendToRateOverride() {
          const el = document.getElementById('inputRateOverride');
          if (!el) return;
          el.value = current;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          setSticky('→ Rate Override');
          try { PenUIManager.showMainPanel('manual'); PenUIManager.showMode('single'); } catch (e) {}
        }
        function loadRateFromAdvance() {
          const route = document.getElementById('fcRoute')?.value?.trim() || '';
          const trucker = document.getElementById('fcTrucker')?.value?.trim() || '';
          const dir = document.querySelector('input[name="fcDir"]:checked')?.value || 'direct';
          if (!route) {
            setSticky('Route required');
            document.getElementById('fcRoute')?.focus();
            return;
          }
          const forceBack = dir === 'backload';
          const info = PenRates.findRate(route, trucker, forceBack);
          if (info.rate == null) {
            setSticky(info.note || 'No rate');
            return;
          }
          current = fmt(info.rate);
          previous = null; operator = null; fresh = true;
          if (exprEl) {
            exprEl.textContent = (info.matchedRoute || route) + (info.isBackload ? ' BL' : '') +
              (info.matchedSupplier ? ' · ' + info.matchedSupplier : '');
            delete exprEl.dataset.sticky;
          }
          render();
        }

        shell.querySelectorAll('.fc-key').forEach(btn => {
          btn.addEventListener('click', () => {
            const act = btn.getAttribute('data-act');
            const val = btn.getAttribute('data-val');
            if (act === 'digit') inputDigit(val);
            else if (act === 'dot') inputDot();
            else if (act === 'op') setOp(val);
            else if (act === 'eq') equals();
            else if (act === 'clear') clearAll();
            else if (act === 'back') backspace();
            else if (act === 'pct2') applyPct(0.02, '2%');
            else if (act === 'pct5') applyPct(0.05, '5%');
            else if (act === 'pct20') applyPct(0.20, '20%');
            else if (act === 'copy') copyResult();
            else if (act === 'toOverride') sendToRateOverride();
          });
        });

        getRateBtn?.addEventListener('click', loadRateFromAdvance);
        document.getElementById('fcRoute')?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); loadRateFromAdvance(); }
        });
        document.getElementById('fcTrucker')?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); loadRateFromAdvance(); }
        });

        // Keyboard / numpad when calculator is focused or pointer is over it
        function isCalcActive() {
          return shell.contains(document.activeElement) || shell.matches(':hover');
        }
        document.addEventListener('keydown', (e) => {
          // Always allow when focus is inside calc (display or advance inputs)
          const inCalc = shell.contains(document.activeElement);
          if (!inCalc && !shell.matches(':hover')) return;
          // Don't steal typing from route/trucker text fields for letters
          const tag = document.activeElement?.tagName;
          const isText = tag === 'INPUT' && document.activeElement !== display &&
            document.activeElement?.type !== 'radio';
          if (isText && !/^(Enter|Escape)$/.test(e.key)) return;

          if (e.key >= '0' && e.key <= '9') {
            e.preventDefault();
            inputDigit(e.key);
          } else if (e.key === '.' || e.key === ',') {
            e.preventDefault();
            inputDot();
          } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
            e.preventDefault();
            setOp(e.key);
          } else if (e.key === 'Enter' || e.key === '=') {
            if (document.activeElement === document.getElementById('fcRoute') ||
                document.activeElement === document.getElementById('fcTrucker')) return;
            e.preventDefault();
            equals();
          } else if (e.key === 'Backspace') {
            if (document.activeElement === display || !isText) {
              e.preventDefault();
              backspace();
            }
          } else if (e.key === 'Escape' || e.key.toLowerCase() === 'c' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            clearAll();
          } else if (e.key === 'Delete') {
            e.preventDefault();
            clearAll();
          }
        });

        // Sync typed value from display when user edits it directly
        display.addEventListener('focus', () => { display.select(); });
        display.addEventListener('input', () => {
          let v = display.value.replace(/[^0-9.\-]/g, '');
          if (v === '' || v === '-') { current = v || '0'; fresh = false; return; }
          current = v;
          fresh = false;
        });
        display.addEventListener('blur', () => {
          const n = parseFloat(current);
          current = isNaN(n) ? '0' : fmt(n);
          render();
        });

        toggle?.addEventListener('click', (e) => {
          e.stopPropagation();
          const min = shell.classList.toggle('minimized');
          toggle.textContent = min ? '+' : '−';
        });
        advBtn?.addEventListener('click', (e) => {
          e.stopPropagation();
          const on = shell.classList.toggle('advanced');
          if (advPanel) advPanel.hidden = !on;
          advBtn.style.background = on ? 'rgba(255,255,255,0.4)' : '';
          if (on) document.getElementById('fcRoute')?.focus();
        });

        // Drag
        let dragging = false, ox = 0, oy = 0;
        header?.addEventListener('pointerdown', (e) => {
          if (e.target.closest('.fc-toggle')) return;
          dragging = true;
          const rect = shell.getBoundingClientRect();
          ox = e.clientX - rect.left;
          oy = e.clientY - rect.top;
          shell.style.right = 'auto';
          shell.style.bottom = 'auto';
          shell.style.left = rect.left + 'px';
          shell.style.top = rect.top + 'px';
          header.setPointerCapture?.(e.pointerId);
          e.preventDefault();
        });
        header?.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          let x = e.clientX - ox;
          let y = e.clientY - oy;
          x = Math.max(0, Math.min(x, window.innerWidth - shell.offsetWidth));
          y = Math.max(0, Math.min(y, window.innerHeight - 40));
          shell.style.left = x + 'px';
          shell.style.top = y + 'px';
        });
        function endDrag(e) {
          dragging = false;
          try { header?.releasePointerCapture?.(e.pointerId); } catch (err) {}
        }
        header?.addEventListener('pointerup', endDrag);
        header?.addEventListener('pointercancel', endDrag);

        render();
      })();

      // datalists
      const dl = document.getElementById('supplierList');
      if (dl) {
        PenRates.listSuppliers().forEach(s => {
          const opt = document.createElement('option');
          opt.value = s;
          dl.appendChild(opt);
        });
      }
      const routeDl = document.getElementById('routeList');
      if (routeDl) {
        PenRates.listVisMinRoutes().forEach(r => {
          const opt = document.createElement('option');
          opt.value = r;
          routeDl.appendChild(opt);
        });
      }
  
      PenUIManager.showMainPanel('manual');
      PenUIManager.showMode('single');
    }
  
    function previewRate() {
      const route = document.getElementById('inputRoute')?.value || '';
      const supplier = document.getElementById('inputSupplier')?.value || '';
      const force = document.getElementById('inputForceBack')?.checked;
      const info = PenRates.findRate(route, supplier, force || undefined);
      const el = document.getElementById('ratePreview');
      if (!el) return;
      if (!route) {
        el.textContent = 'Enter route to preview matched rate';
        return;
      }
      if (info.rate != null) {
        el.innerHTML = `Matched: <strong>${PenUtils.formatMoney(info.rate)}</strong> (${info.source}) — ${PenUtils.escapeHtml(info.note || '')} ${info.matchedSupplier ? '· ' + PenUtils.escapeHtml(info.matchedSupplier) : ''}`;
      } else {
        el.textContent = info.note || 'No rate found';
      }
    }
  
    function runManual() {
      const route = document.getElementById('inputRoute')?.value?.trim() || '';
      const supplier = document.getElementById('inputSupplier')?.value?.trim() || '';
      const planTT = document.getElementById('inputPlanTT')?.value;
      const actualTT = document.getElementById('inputActualTT')?.value;
      const rateOverride = document.getElementById('inputRateOverride')?.value;
      const forceBack = document.getElementById('inputForceBack')?.checked;
      const status = document.getElementById('inputStatus')?.value || '';
  
      if (!route && !planTT && status !== 'Broken') {
        alert('Please enter at least Route and Plan / Actual travel times.');
        return;
      }
      // Broken can compute from rate alone (override or looked-up rate)
      if (status === 'Broken' && !route && !(rateOverride || rateOverride === 0)) {
        // still allow if rate override present
      }
      const result = PenCalculator.computeOne({
        route, supplier, planTT, actualTT,
        rateOverride: rateOverride || null,
        forceBackload: forceBack,
        status
      });
      PenUIManager.renderManualResult(result);
    }
  
    /**
     * Parse multi-line paste.
     * Accepts separators: |  ,  tab
     * Columns (in order): Route | Actual TT | Plan TT | Trucker [, Rate]
     */
    function parseMultiPaste(text) {
      const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const rows = [];
      for (const line of lines) {
        // skip header-like lines
        const lower = line.toLowerCase();
        if (lower.startsWith('route') && (lower.includes('actual') || lower.includes('plan') || lower.includes('trucker') || lower.includes('supplier'))) continue;

        let parts;
        if (line.includes('|')) {
          parts = line.split('|').map(p => p.trim());
        } else if (line.includes('\t')) {
          parts = line.split('\t').map(p => p.trim());
        } else {
          parts = line.split(',').map(p => p.trim());
        }
        if (parts.length < 3) continue;

        // Order: Route | Actual TT | Plan TT | Trucker [, Rate]
        const route = parts[0] || '';
        const actualTT = parts[1] || '';
        const planTT = parts[2] || '';
        const supplier = parts[3] || '';
        let rateOverride = null;
        if (parts[4] != null && parts[4] !== '') {
          const n = parseFloat(String(parts[4]).replace(/,/g, ''));
          if (!isNaN(n)) rateOverride = n;
        }
        if (!route && !planTT && !actualTT) continue;
        rows.push({ route, supplier, planTT, actualTT, rateOverride });
      }
      return rows;
    }

    function runMulti() {
      const text = document.getElementById('multiPasteArea')?.value || '';
      const rows = parseMultiPaste(text);
      if (!rows.length) {
        alert('No valid lines found. Use format:\nRoute | Actual TT | Plan TT | Trucker\n(one per line)');
        return;
      }
      const results = PenCalculator.computeBatch(rows);
      PenUIManager.renderMultiResults(results);
    }
  
    async function handleFile(file) {
      if (!file) return;
      const loading = document.getElementById('loading');
      const results = document.getElementById('results');
      if (loading) loading.classList.remove('hidden');
      if (results) results.classList.add('hidden');
      try {
        const { rows, count, fileName } = await PenFileProcessor.processFile(file);
        if (!count) {
          alert('No usable rows found in the file.');
          if (loading) loading.classList.add('hidden');
          return;
        }
        const computed = PenCalculator.computeBatch(rows);
        const info = document.getElementById('fileInfo');
        if (info) info.textContent = `${fileName} · ${count} trips processed`;
        PenUIManager.renderBatch(computed);
      } catch (err) {
        console.error(err);
        alert('Error processing file: ' + err.message);
      } finally {
        if (loading) loading.classList.add('hidden');
      }
    }
  
    return { init, runManual, runMulti, handleFile };
  })();
  
  document.addEventListener('DOMContentLoaded', () => PenApp.init());
