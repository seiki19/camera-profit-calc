'use strict';
const INPUT_KEYS=['cost','sellUSD','sellGBP','sellYahoo','sellMercari'];
const DRAFT_KEY='profit-calc:draft:v1';
const yenFmt=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0});
const usdFmt=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const pctFmt=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1});
const esc=SettingForm.escape;
let currentSettings,latestResults=[];
const fmtYen=v=>Number.isFinite(v)?`${v<0?'−':''}${yenFmt.format(Math.abs(v))} 円`:'—';
const fmtUsd=v=>`$${usdFmt.format(v)}`;
const fmtPercent=v=>Number.isFinite(v)?`${pctFmt.format(v)}%`:'—';
function readInputs(){return Object.fromEntries(INPUT_KEYS.map(k=>[k,Profit.parseNumber(document.getElementById(k).value)]));}
function row(label,value,extra=''){return `<div class="detail-row ${extra}"><dt>${label}</dt><dd>${value}</dd></div>`;}
function renderUs(result,raw){
  const root=document.getElementById('usResult'),d=result.detail;
  if(!d?.ok){root.className='card us-result';root.innerHTML=`<div class="card-heading"><h2>eBay US 予想利益</h2><span class="tag">DDP込み</span></div><div class="profit-hero muted">—<small>円</small></div><p class="empty-help">${esc(result.error||(!Number.isFinite(raw.cost)||raw.cost<0?'仕入価格を0円以上で入力してください。':'商品販売価格を入力すると計算します。'))}</p>`;return;}
  root.className=`card us-result ${d.profit>=0?'is-profit':'is-loss'}`;
  const shippingMode=currentSettings.usShippingMode==='auto'?'自動計算した受取送料':'入力した受取送料';
  root.innerHTML=`<div class="card-heading"><h2>eBay US 予想利益</h2><span class="tag">${currentSettings.usAdRate>0?'広告費込み':'広告なしの試算'}</span></div>
    <div class="profit-hero" id="usProfit">${d.profit<0?'−':''}${yenFmt.format(Math.abs(d.profit))}<small>円</small></div>
    <div class="profit-ratios"><span>売上に対する利益率 <b>${fmtPercent(d.salesMargin)}</b></span><span>仕入れに対する利益率 <b>${fmtPercent(d.margin)}</b></span></div>
    <div class="shipping-highlight"><div><span>${shippingMode}</span><strong id="shippingResult">${fmtUsd(d.shippingUsd)}</strong></div><small>商品代との合計 ${fmtUsd(d.grossUsd)}<br>送料の計算目安 ${fmtUsd(d.recommendedShippingUsd)}</small></div>
    ${d.shippingShortfallUsd>0?`<p class="inline-warning">受取送料が輸送・DDP費用を${fmtUsd(d.shippingShortfallUsd)}下回っています。差額は利益から差し引かれます。</p>`:''}
    <dl class="detail-list">${row('販売手数料控除後の円受取額',fmtYen(d.receiptJpy))}${row('仕入価格',`− ${fmtYen(raw.cost)}`)}${row('実際の輸送費',`− ${fmtYen(d.transport.totalJpy)}`)}${row('関税・DDP費用',`− ${fmtYen(d.ddpJpy)}`)}${row('修理・梱包など',`− ${fmtYen(currentSettings.usOtherCostJpy)}`)}</dl>
    <details class="breakdown" id="breakdown"><summary>関税・手数料の内訳を見る</summary><h3>関税・通関の費用</h3><dl class="detail-list">${row(`関税（合計${fmtPercent(d.dutyRate*100)}）`,fmtUsd(d.ddp.dutyUsd))}${row('現地税金元払い請求手数料',`${fmtUsd(d.ddp.paidUsd)} / ${fmtYen(d.ddp.paidJpy)}`)}${row('規制手数料',fmtUsd(d.ddp.regulatoryUsd))}${row('正式通関処理料',fmtUsd(d.ddp.clearanceUsd))}${row('MPF（正式通関）',fmtUsd(d.ddp.mpfUsd))}${row('その他の輸入諸税・実費',fmtUsd(d.ddp.importTaxUsd+d.ddp.otherUsd))}${row('米国関税処理手数料 2.1%',fmtUsd(d.ddp.processingUsd))}${row('DDP合計',fmtUsd(d.ddp.totalUsd),'total')}</dl><p class="field-note">商品分類 HTS：${esc(d.hts)}${d.manualDuty?'（合計税率を手動指定）':''}。800ドル以下も関税を計算します。</p>
    <h3>販売・送金の費用</h3><dl class="detail-list">${row('手数料計算の基礎額',fmtUsd(d.feeBaseUsd))}${row('うち購入者の売上税（売主収入外）',fmtUsd(d.buyerTaxUsd))}${row('eBay落札手数料（固定費含む）',fmtUsd(d.fvfUsd))}${row('海外決済手数料',fmtUsd(d.intlUsd))}${row('広告費',fmtUsd(d.adUsd))}${row('その他販売手数料',fmtUsd(d.otherFeeUsd))}${row('販売手数料の消費税',fmtUsd(d.feeTaxUsd))}${row('販売手数料合計',fmtUsd(d.feeTotalUsd),'total')}${row('送金費用控除後の換算レート',`${pctFmt.format(d.receiptRate)} 円/USD`)}</dl>
    ${d.transport.billedKg?`<h3>輸送費の試算</h3><dl class="detail-list">${row('料金表の課金重量',`${d.transport.billedKg} kg`)}${row('容積重量',`${d.transport.volumetricKg.toFixed(3)} kg`)}${row('基本運賃',fmtYen(d.transport.baseJpy))}${row('繁忙期追加金',fmtYen(d.transport.demandJpy))}${row('燃油割増金',fmtYen(d.transport.fuelJpy))}</dl><p class="field-note">登録運賃と入力された燃油率による参考値です。最新の契約運賃はCPaSSで確認してください。</p>`:''}
    <p class="field-note">予備費${fmtUsd(d.bufferUsd)}は自動送料へ加算する額です。実費としての控除はしません。表示金額は丸めていますが、利益は丸め前の販売手数料で計算します。</p></details>`;
}
function render(results,raw){
  renderUs(results[0],raw);
  const hasOther=['sellGBP','sellYahoo','sellMercari'].some(key=>Number.isFinite(raw[key])&&raw[key]>0);
  document.getElementById('usResult').hidden=hasOther&&!(Number.isFinite(raw.sellUSD)&&raw.sellUSD>0);
  const best=Profit.findBest(results);
  const domestic=results.filter(r=>r.key==='yahoo'||r.key==='mercari');
  document.getElementById('domesticResults').innerHTML=`<h2 class="domestic-result-heading">国内の予想利益</h2><div class="results">${domestic.map(r=>{
    const d=r.detail?.ok?r.detail:null;
    const message=r.error||(!Number.isFinite(raw.cost)||raw.cost<0?'仕入価格を入力してください。':'販売価格を入力すると計算します。');
    return `<article data-platform="${r.key}" class="result-card domestic-result ${Number.isFinite(r.profit)?r.profit>=0?'is-profit':'is-loss':'is-empty'} ${best?.key===r.key&&r.profit>0?'is-best':''}"><div class="result-head"><span class="badge badge-${r.key}">${r.label}</span>${best?.key===r.key&&r.profit>0?'<small>最高利益</small>':''}</div><div class="profit">${fmtYen(r.profit)}</div><div class="margin">仕入れに対して ${fmtPercent(r.margin)}</div>${d?`<dl class="detail-list">${row('販売価格',fmtYen(d.saleJpy))}${row('手数料 10%',`− ${fmtYen(d.feeJpy)}`)}${row('仕入価格',`− ${fmtYen(d.costJpy)}`)}${row('国内送料',`− ${fmtYen(d.shippingJpy)}`)}</dl>`:`<p class="field-note">${esc(message)}</p>`}</article>`;
  }).join('')}</div>`;
  const comparisons=results.filter(r=>r.key==='ebayUK'&&Number.isFinite(raw[r.sellField])&&raw[r.sellField]>0);
  document.getElementById('results').innerHTML=comparisons.map(r=>`<article class="result-card ${Number.isFinite(r.profit)?r.profit>=0?'is-profit':'is-loss':'is-empty'} ${best?.key===r.key&&r.profit>0?'is-best':''}"><div class="result-head"><span class="badge badge-${r.key}">${r.label}</span>${best?.key===r.key&&r.profit>0?'<small>最高利益</small>':''}</div><div class="profit">${fmtYen(r.profit)}</div><div class="margin">仕入れに対して ${fmtPercent(r.margin)}</div>${r.error?`<p class="field-note">${esc(r.error)}</p>`:''}</article>`).join('');
}
function recalc(){
  const raw=readInputs();latestResults=Profit.calcAll(raw,currentSettings);const wasOpen=document.getElementById('breakdown')?.open;
  render(latestResults,raw);if(wasOpen&&document.getElementById('breakdown'))document.getElementById('breakdown').open=true;
  const origin=Profit.FIELDS.find(f=>f.key==='usOrigin').options.find(([key])=>key===currentSettings.usOrigin)?.[1]??'要確認';
  const category=Profit.FIELDS.find(f=>f.key==='usCategory').options.find(([key])=>key===currentSettings.usCategory)?.[1]??'要確認';
  document.getElementById('assumptionSummary').textContent=`${origin} / ${category} / 売上換算 ${Number.isFinite(currentSettings.usdRate)?currentSettings.usdRate:'—'}円 / ${currentSettings.usShippingMode==='auto'?'送料自動計算':'受取送料を指定'}`;
  try{localStorage.setItem(DRAFT_KEY,JSON.stringify(Object.fromEntries(INPUT_KEYS.map(k=>[k,document.getElementById(k).value]))));}catch{}
}
function changeSettings(){
  const form=document.getElementById('quickSettings'),values=SettingForm.collect(form);currentSettings={...currentSettings,...values};SettingForm.toggle(form,currentSettings);
  const errors=Profit.validateSettings(currentSettings);const status=document.getElementById('settingsError');status.textContent=errors[0]??'';
  if(!errors.length){try{Store.saveSettings(values);}catch(e){status.textContent=e.message;}}recalc();
}
function showToast(message){const t=document.getElementById('toast');t.textContent=message;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),2600);}
function changeDomesticSettings(){
  const values=SettingForm.collect(document.getElementById('domesticSettings'));
  currentSettings={...currentSettings,...values};
  const errors=Profit.validateSettings(currentSettings,[Profit.DOMESTIC_GROUP]);
  document.getElementById('domesticSettingsError').textContent=errors[0]??'';
  const valid=Object.fromEntries(Profit.DOMESTIC_GROUP.fields.filter(f=>!Profit.fieldError(f,values[f.key])).map(f=>[f.key,values[f.key]]));
  if(Object.keys(valid).length){try{Store.saveSettings(valid);}catch(error){document.getElementById('domesticSettingsError').textContent=error.message;}}
  recalc();
}
function saveToHistory(){
  const input=readInputs(),valid=latestResults.filter(r=>Number.isFinite(r.profit));
  if(!Number.isFinite(input.cost)||input.cost<0||!valid.length){showToast('仕入価格・販売価格・計算条件を確認してください。');return;}
  if(latestResults.some(r=>Number.isFinite(input[r.sellField])&&input[r.sellField]>0&&r.error)){showToast('各販路の計算条件を確認してから保存してください。');return;}
  try{Store.pushHistory({input,settings:currentSettings,results:latestResults,best:Profit.findBest(latestResults)?.key??null});showToast('計算条件と利益内訳を履歴に保存しました。');}catch{showToast('履歴を保存できません。端末の空き容量・保存許可を確認してください。');}
}
function init(){
  currentSettings=Store.loadSettings();SettingForm.mount(document.getElementById('quickSettings'),currentSettings);
  for(const field of Profit.DOMESTIC_GROUP.fields)document.getElementById(field.key).value=currentSettings[field.key];
  const domesticForm=document.getElementById('domesticSettings');
  domesticForm.addEventListener('input',changeDomesticSettings);domesticForm.addEventListener('change',changeDomesticSettings);domesticForm.addEventListener('submit',event=>event.preventDefault());
  try{const draft=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(draft&&typeof draft==='object')for(const k of INPUT_KEYS)if(typeof draft[k]==='string'||Number.isFinite(draft[k]))document.getElementById(k).value=draft[k];}catch{}
  for(const k of INPUT_KEYS)document.getElementById(k).addEventListener('input',recalc);
  const form=document.getElementById('quickSettings');form.addEventListener('input',changeSettings);form.addEventListener('change',changeSettings);form.addEventListener('submit',e=>e.preventDefault());
  document.getElementById('saveBtn').addEventListener('click',saveToHistory);
  document.getElementById('clearBtn').addEventListener('click',()=>{for(const k of INPUT_KEYS)document.getElementById(k).value='';recalc();document.getElementById('cost').focus();});
  recalc();if(Store.hasError())showToast('端末の保存データを読めないため、参考設定で表示しています。');
}
document.addEventListener('DOMContentLoaded',init);
