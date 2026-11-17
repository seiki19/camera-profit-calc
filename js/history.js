'use strict';
const yenFmt=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0});
const usdFmt=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const dtFmt=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtYen=v=>Number.isFinite(v)?`${v<0?'−':''}${yenFmt.format(Math.abs(v))} 円`:'—';
function showToast(message){const t=document.getElementById('toast');t.textContent=message;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400);}
function render(){
  const list=Store.loadHistory(),root=document.getElementById('historyList');document.getElementById('empty').classList.toggle('hidden',list.length>0);
  root.innerHTML=list.map(h=>{
    const cards=h.results.filter(r=>r&&typeof r==='object').map(r=>`<div class="history-result ${Number.isFinite(r.profit)?r.profit>=0?'is-profit':'is-loss':'is-empty'} ${h.best===r.key&&r.profit>0?'is-best':''}"><span class="badge">${escapeHtml(r.label??r.key??'販路')}</span><span class="history-profit">${fmtYen(r.profit)}</span><span class="history-margin">仕入れに対して ${Number.isFinite(r.margin)?Number(r.margin).toFixed(1)+'%':'—'}</span></div>`).join('');
    const us=h.results.find(r=>r?.key==='ebay')?.detail;
    const snapshot=us?.ok?`<details class="breakdown"><summary>保存時のUS計算条件</summary><p class="field-note">商品 ${Number.isFinite(h.input?.sellUSD)?'$'+usdFmt.format(h.input.sellUSD):'—'} / 受取送料 $${usdFmt.format(us.shippingUsd)} / 関税率 ${(us.dutyRate*100).toFixed(1)}%<br>輸送費 ${fmtYen(us.transport.totalJpy)} / DDP費用 $${usdFmt.format(us.ddp.totalUsd)}<br>広告料率 ${Number(h.settings?.usAdRate*100).toFixed(1)}% / 実質受取レート ${Number(us.receiptRate).toFixed(2)} 円/USD</p></details>`:'';
    const timestamp=new Date(h.savedAt);const date=Number.isFinite(timestamp.getTime())?dtFmt.format(timestamp):'日時不明';
    const version=h.calculationVersion==='us-ddp-v3-domestic'?'DDP・国内10%対応 / 保存時の計算':h.calculationVersion==='us-ddp-v2'?'US DDP対応版 / 保存時の計算':'旧版の計算結果（保存時のまま）';
    const domestic=h.results.filter(r=>(r?.key==='yahoo'||r?.key==='mercari')&&r.detail?.ok).map(r=>`<p class="field-note">${escapeHtml(r.label)}：手数料10% ${fmtYen(r.detail.feeJpy)} / 国内送料 ${fmtYen(r.detail.shippingJpy)}</p>`).join('');
    return `<li class="history-item" data-id="${escapeHtml(h.id)}"><header class="history-head"><div><div class="history-date">${date}</div><div class="history-cost">仕入 ${fmtYen(h.input?.cost)}</div><div class="history-version">${version}</div></div><button class="btn-icon" data-action="delete" aria-label="この履歴を削除">削除</button></header><div class="history-results">${cards}</div>${domestic}${snapshot}</li>`;
  }).join('');
}
document.addEventListener('DOMContentLoaded',()=>{
  render();document.getElementById('historyList').addEventListener('click',event=>{
    const btn=event.target.closest('[data-action="delete"]');if(!btn||!confirm('この履歴を削除しますか？'))return;
    try{Store.removeHistory(btn.closest('.history-item').dataset.id);render();showToast('履歴を削除しました。');}catch{showToast('履歴の変更を保存できません。');}
  });
  document.getElementById('clearAllBtn').addEventListener('click',()=>{
    const count=Store.loadHistory().length;if(!count||!confirm(`履歴${count}件をすべて削除しますか？`))return;
    try{Store.clearHistory();render();showToast('履歴を削除しました。');}catch{showToast('履歴の変更を保存できません。');}
  });
});
