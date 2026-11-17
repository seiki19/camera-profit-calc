'use strict';
(function(){
  const SETTINGS_KEY='profit-calc:settings:v2',OLD_SETTINGS_KEY='profit-calc:settings:v1';
  const HISTORY_KEY='profit-calc:history:v1',HISTORY_MAX=200;
  let fallbackSettings=null,storageError=false;
  function read(key,fallback){try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback;}catch{storageError=true;return fallback;}}
  function isObject(v){return v&&typeof v==='object'&&!Array.isArray(v);}
  function migrateDomestic(saved){
    const merged={...window.Profit.DEFAULT_SETTINGS,...saved};
    for(const key of ['domesticYahooShip','domesticMercariShip']){
      if(!Object.prototype.hasOwnProperty.call(saved,key)&&Number.isFinite(saved.yahooShip))merged[key]=saved.yahooShip;
    }
    return merged;
  }
  function loadSettings(){
    if(fallbackSettings)return {...fallbackSettings};
    const saved=read(SETTINGS_KEY,null);
    if(isObject(saved))return migrateDomestic(saved);
    const old=read(OLD_SETTINGS_KEY,{}),s={...window.Profit.DEFAULT_SETTINGS};
    // US旧料率・旧送料は意味が変わるので移さない。UK等の既存条件だけ引き継ぐ。
    const keys=['gbpRate','ebayIntlShip','payPalRateUK','payPalFixUK','fxFeeUK','yahooShip','yahooFeeRate','yahooAddon','mercariFeeRate','usdRate'];
    if(isObject(old))for(const key of keys)if(Number.isFinite(old[key]))s[key]=old[key];
    if(isObject(old)&&Number.isFinite(old.yahooShip)){
      s.domesticYahooShip=old.yahooShip;s.domesticMercariShip=old.yahooShip;
    }
    return s;
  }
  function saveSettings(obj){
    const merged={...loadSettings(),...obj};
    try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(merged));fallbackSettings=null;storageError=false;}
    catch{fallbackSettings=merged;storageError=true;throw Error('端末に保存できません。この画面内では計算できますが、再読込すると設定が戻ります。');}
    return merged;
  }
  function resetSettings(){const s={...window.Profit.DEFAULT_SETTINGS};saveSettings(s);return s;}
  function loadHistory(){const raw=read(HISTORY_KEY,[]);return Array.isArray(raw)?raw.filter(h=>isObject(h)&&typeof h.id==='string'&&Number.isFinite(h.savedAt)&&Array.isArray(h.results)):[];}
  function pushHistory(entry){
    const list=loadHistory();const id=window.crypto?.randomUUID?.()??`id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const item={...entry,id,savedAt:Date.now(),calculationVersion:'us-ddp-v3-domestic'};
    list.unshift(item);localStorage.setItem(HISTORY_KEY,JSON.stringify(list.slice(0,HISTORY_MAX)));return item;
  }
  function removeHistory(id){localStorage.setItem(HISTORY_KEY,JSON.stringify(loadHistory().filter(h=>h.id!==id)));}
  function clearHistory(){localStorage.removeItem(HISTORY_KEY);}
  window.Store={loadSettings,saveSettings,resetSettings,loadHistory,pushHistory,removeHistory,clearHistory,hasError:()=>storageError};
})();
