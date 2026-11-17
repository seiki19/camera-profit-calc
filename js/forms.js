'use strict';
(function(){
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function mount(form,settings,includeLegacy=false){
    const groups=includeLegacy?[...Profit.GROUPS,Profit.DOMESTIC_GROUP,Profit.LEGACY_GROUP]:Profit.GROUPS;
    form.innerHTML=groups.map((g,i)=>`<details class="group" ${i===0?'open':''}><summary>${escape(g.title)}</summary><div class="settings-grid">${g.fields.map(f=>{
      const value=settings[f.key];
      const control=f.options?`<select id="setting-${f.key}" name="${f.key}">${f.options.map(([key,label])=>`<option value="${key}" ${value===key?'selected':''}>${escape(label)}</option>`).join('')}</select>`:
        `<input id="setting-${f.key}" type="text" inputmode="decimal" name="${f.key}" value="${escape(f.percent?Number((value*100).toFixed(8)):value)}" autocomplete="off">`;
      return `<label class="field setting-field" data-key="${f.key}"><span class="field-label">${escape(f.label)}${f.percent||f.unit?` <small>${f.percent?'%':escape(f.unit)}</small>`:''}</span>${control}${f.note?`<small class="field-note">${escape(f.note)}</small>`:''}</label>`;
    }).join('')}</div></details>`).join('');
    toggle(form,settings);
  }
  function collect(form){
    const out={};for(const el of form.querySelectorAll('[name]')){
      const f=Profit.FIELDS.find(f=>f.key===el.name);if(!f)continue;
      const value=f.options?el.value:Profit.parseNumber(el.value);
      out[f.key]=f.percent?value/100:value;
    }return out;
  }
  function toggle(form,settings){for(const f of Profit.FIELDS){const label=form.querySelector(`[data-key="${f.key}"]`);if(label)label.hidden=Boolean(f.when&&settings[f.when[0]]!==f.when[1]);}}
  window.SettingForm={mount,collect,toggle,escape};
})();
