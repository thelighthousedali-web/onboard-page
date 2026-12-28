// 허브 안내창(12-28). 브라우저 기본 confirm·alert·prompt 대신 쓴다. 두 허브가 같은 파일을 쓰므로 고치면 양쪽에 함께 넣을 것
//   if (!await hubConfirm('지울까요?')) return;      hubAlert('저장하지 못했습니다');
//   const why = await hubPrompt('사유를 적어 주세요', '', { match }); // 취소하면 null(기본 prompt와 같음). match를 주면 똑같이 입력해야 확인이 눌린다
// 첫 줄은 제목, 다음 줄부터는 설명으로 보인다. 확인 버튼 이름은 물음(…할까요?)에서 정한다
(() => {
  const css = `.hubdlg{position:fixed;inset:0;z-index:100000;background:rgba(15,20,28,.45);display:flex;align-items:center;justify-content:center;padding:20px}
.hubdlg>div{background:#fff;border-radius:14px;width:100%;max-width:420px;max-height:calc(100vh - 40px);overflow:auto;padding:24px;box-sizing:border-box;box-shadow:0 20px 60px rgba(0,0,0,.25);color:#1A2128;font-family:inherit;word-break:keep-all;overflow-wrap:anywhere;text-align:left}
.hubdlg h2{margin:0;font-size:16px;line-height:1.55;font-weight:600;white-space:pre-line}
.hubdlg p{margin:8px 0 0;font-size:14px;line-height:1.65;color:#4C5967;white-space:pre-line}
.hubdlg input,.hubdlg textarea{display:block;width:100%;box-sizing:border-box;margin-top:14px;padding:10px 12px;border:1.5px solid #D5DAE0;border-radius:9px;font:inherit;font-size:15px;color:inherit;background:#fff;outline:0;resize:vertical}
.hubdlg input:focus,.hubdlg textarea:focus{border-color:#FF5500}
.hubdlg footer{display:flex;justify-content:flex-end;gap:8px;margin-top:22px}
.hubdlg footer button{min-width:76px;min-height:40px;padding:0 16px;border-radius:9px;border:1px solid #D5DAE0;background:#fff;color:#33404D;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.hubdlg footer button:hover{background:#F5F6F8}
.hubdlg footer .ok{background:#FF5500;border-color:#FF5500;color:#fff}.hubdlg footer .ok:hover{background:#D94700}
.hubdlg footer .ok.del{background:#C0272D;border-color:#C0272D}.hubdlg footer .ok.del:hover{background:#9F1F24}
.hubdlg footer .ok:disabled{background:#C9CED5;border-color:#C9CED5;cursor:default}
.hubdlg button:focus-visible{outline:3px solid rgba(255,85,0,.35);outline-offset:1px}
@media(max-width:480px){.hubdlg footer button{flex:1;min-height:46px;font-size:15px}.hubdlg input,.hubdlg textarea{font-size:16px}}`;
  const open = []; // 겹쳐 뜬 창. 마지막 것이 키를 받는다
  const okName = m => { const q = (m.match(/[^.\n!]*(까요|니까)\?/g) || [m]).pop();
    return /지울까|삭제|뺄까|빼시/.test(q) ? [/뺄까|빼시/.test(q) ? '빼기' : '삭제', 'del'] : /초기화/.test(q) ? ['초기화', 'del'] : /보낼까|발송/.test(q) ? ['보내기'] : [(/(닫|제출|저장|공유|승인|반려)(을|할)까/.exec(q) || [])[1]?.replace('닫', '닫기') || '확인']; };
  function show(kind, msg, def, opt) {
    msg = String(msg ?? '').replace(/^⚠️\s*/, '');
    return new Promise(done => {
      if (!document.getElementById('hubdlg-css')) document.head.insertAdjacentHTML('beforeend', `<style id="hubdlg-css">${css}</style>`);
      const back = document.activeElement, el = document.createElement('div'), i = msg.indexOf('\n');
      const [name, del] = kind === 'alert' ? ['확인'] : kind === 'prompt' ? (opt.match ? ['삭제', 'del'] : ['확인']) : okName(msg);
      el.className = 'hubdlg';
      el.innerHTML = `<div role="${kind === 'prompt' ? 'dialog' : 'alertdialog'}" aria-modal="true" aria-labelledby="hubdlg-t"><h2 id="hubdlg-t"></h2><p></p>${kind !== 'prompt' ? '' : /사유|이유/.test(msg) ? '<textarea rows="3"></textarea>' : '<input>'}<footer>${kind === 'alert' ? '' : `<button type="button" class="no">${/취소/.test(msg) ? '닫기' : '취소'}</button>`}<button type="button" class="ok ${del || ''}">${name}</button></footer></div>`;
      el.querySelector('h2').textContent = i < 0 ? msg : msg.slice(0, i);
      const p = el.querySelector('p'), rest = i < 0 ? '' : msg.slice(i + 1).trim(); if (rest) p.textContent = rest; else p.remove();
      const inp = el.querySelector('input,textarea'), ok = el.querySelector('.ok'), no = el.querySelector('.no');
      const end = v => { if (!open.includes(el)) return; open.splice(open.indexOf(el), 1); el.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); done(v); };
      el._no = () => end(kind === 'alert' ? undefined : kind === 'prompt' ? null : false);
      const yes = () => { if (!ok.disabled) end(kind === 'alert' ? undefined : kind === 'prompt' ? inp.value : true); };
      ok.addEventListener('click', yes); no?.addEventListener('click', el._no);
      if (inp) {
        inp.value = def ?? ''; inp.setAttribute('aria-labelledby', 'hubdlg-t');
        const chk = () => { ok.disabled = !!opt.match && inp.value.trim() !== String(opt.match).trim(); }; chk();
        inp.addEventListener('input', chk);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && inp.tagName === 'INPUT') { e.preventDefault(); yes(); } });
      }
      document.body.appendChild(el); open.push(el);
      (inp || (del ? no : ok)).focus({ preventScroll: true }); inp?.select();
    });
  }
  window.hubConfirm = msg => show('confirm', msg);
  window.hubAlert = msg => show('alert', msg);
  window.hubPrompt = (msg, def, opt) => show('prompt', msg, def, opt || {});

  // 키: 안내창이 떠 있으면 뒤 화면은 키를 받지 않는다. 안내창이 없으면 Esc로 맨 위 창(.modal-bg)을 닫는다
  addEventListener('keydown', e => {
    const el = open[open.length - 1];
    if (el) {
      if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); el._no(); }
      else if (e.key === 'Tab') { const f = [...el.querySelectorAll('input,textarea,button:not(:disabled)')], n = f.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1); e.preventDefault(); f[(n + f.length) % f.length].focus(); }
      else if (!el.contains(document.activeElement)) { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (e.key !== 'Escape' || e.isComposing) return;
    const m = [...document.querySelectorAll('.modal-bg')].filter(x => x.offsetParent !== null || getComputedStyle(x).display !== 'none').pop(); if (!m) return;
    const over = [...document.querySelectorAll('.pf-drawer-wrap,#pf-menu-pop')].pop();
    if (over && (m.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING)) return; // 창 위에 옆 패널이 떠 있으면 그것부터(각자 처리)
    const x = m.querySelector('.modal-close') || m.querySelector('.modal-foot [data-x],[id$="arch-close"]'); if (!x || x.disabled) return; // 닫기 버튼이 없는 창은 Esc로도 닫지 않는다
    e.preventDefault(); e.stopImmediatePropagation();
    if (!m.dataset.typed) { x.click(); return; }
    hubConfirm('입력한 내용이 저장되지 않습니다. 닫을까요?').then(y => { if (y) x.click(); });
  }, true);
  document.addEventListener('input', e => { if (e.isTrusted !== false && e.target.type !== 'search') { const m = e.target.closest?.('.modal-bg'); if (m) m.dataset.typed = '1'; } }, true);
  addEventListener('popstate', () => { [...open].forEach(el => el._no()); }); // 뒤로 가면 안내창은 '취소'로 닫는다
})();
