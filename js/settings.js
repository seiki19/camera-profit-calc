'use strict';
function showToast(message){const t=document.getElementById('toast');t.textContent=message;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),2600);}
function init(){
  const form=document.getElementById('settingsForm'),status=document.getElementById('settingsError');
  SettingForm.mount(form,Store.loadSettings(),true);
  form.addEventListener('change',()=>SettingForm.toggle(form,SettingForm.collect(form)));
  form.addEventListener('submit',event=>{
    event.preventDefault();const values={...Store.loadSettings(),...SettingForm.collect(form)};
    const errors=Profit.validateSettings(values,[...Profit.GROUPS,Profit.DOMESTIC_GROUP,Profit.LEGACY_GROUP]);status.textContent=errors[0]??'';
    if(errors.length){for(const group of form.querySelectorAll('details'))group.open=true;return;}
    try{Store.saveSettings(values);showToast('設定を保存しました。');}catch(e){status.textContent=e.message;}
  });
  document.getElementById('resetBtn').addEventListener('click',()=>{
    if(!confirm('設定だけを参考初期値に戻します。履歴は残ります。よろしいですか？'))return;
    try{SettingForm.mount(form,Store.resetSettings(),true);status.textContent='';showToast('参考初期値に戻しました。');}catch(e){status.textContent=e.message;}
  });
}
document.addEventListener('DOMContentLoaded',init);
