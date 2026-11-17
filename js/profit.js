/* 米国向けDDP費用・利益計算。通貨ごとの端数をDecimalで扱う。 */
(function (root) {
  'use strict';
  const Decimal = typeof module === 'object' && module.exports ? require('./vendor/decimal.js') : root.Decimal;
  const data = typeof module === 'object' && module.exports ? require('./shipping-data.js') : root.ShippingData;
  const D = Decimal.clone({ precision: 40 });
  const dec = value => new D(value);
  const usd = value => dec(value).toDecimalPlaces(2, D.ROUND_UP);
  const yen = value => dec(value).toDecimalPlaces(0, D.ROUND_UP);
  const DEFAULT_SETTINGS = {
    usdRate: 150, gbpRate: 200, yahooShip: 630, ebayIntlShip: 4297,
    domesticYahooShip: 630, domesticMercariShip: 630,
    payPalRateUK: 0.19, payPalFixUK: 0.30, fxFeeUK: 0.025,
    yahooFeeRate: 0.10, yahooAddon: 960, mercariFeeRate: 0.10,
    usExpenseRate: 150, usFxFee: 0.02,
    usShippingMode: 'auto', usManualShippingUsd: 68,
    usTransportMode: 'total', usTransportJpy: 4500,
    usWeightKg: 1, usLengthCm: 24.6, usWidthCm: 16.6, usHeightCm: 16,
    usFuelPublished: 0.50, usFuelDiscount: 0.25, usDemandPerKg: 229.5,
    usAdditionalJpy: 0, usOptionsJpy: 0,
    usOrigin: 'JP', usCategory: 'DIGITAL_CAMERA', usDutyMode: 'auto', usManualDutyRate: 0.125,
    usEntryType: 'INFORMAL', usImportTaxUsd: 0, usOtherImportUsd: 0,
    usBufferFixed: 5, usBufferRate: 0, usOtherCostJpy: 0,
    usFvfRate: 0.136, usIntlRate: 0.0135, usAdRate: 0,
    usOtherFeeRate: 0, usFeeTaxRate: 0.10, usBuyerTaxRate: 0,
    usFeeTierUsd: 7500, usFeeAboveRate: 0.0235,
    usFixedFee: 0.40, usSmallFixedFee: 0.30, usSmallThreshold: 10,
  };
  const F = (key, label, extra = {}) => ({ key, label, ...extra });
  const GROUPS = [
    { title: '受取送料と発送費用', fields: [
      F('usShippingMode', '購入者から受け取る送料', { options: [['auto','DDP費用から自動計算'],['manual','設定済みの送料を入力']] }),
      F('usManualShippingUsd', '購入者に請求する送料', { unit:'USD', when:['usShippingMode','manual'] }),
      F('usTransportMode', '輸送費の見積方法', { options:[['total','燃油等を含む合計額を入力'],['weight','重さと箱のサイズから試算']] }),
      F('usTransportJpy', '配送会社へ払う輸送費の合計', { unit:'円', note:'関税・DDP手数料は含めません。初期4,500円は計算例です。', when:['usTransportMode','total'] }),
      F('usWeightKg','梱包後の実重量',{unit:'kg',positive:true,when:['usTransportMode','weight']}),
      F('usLengthCm','箱の長さ',{unit:'cm',positive:true,when:['usTransportMode','weight']}),
      F('usWidthCm','箱の幅',{unit:'cm',positive:true,when:['usTransportMode','weight']}),
      F('usHeightCm','箱の高さ',{unit:'cm',positive:true,when:['usTransportMode','weight']}),
      F('usFuelPublished','DHL公表の燃油率',{percent:true,max:2,note:'初期50%は参考値。発送週の公表率へ変更してください。',when:['usTransportMode','weight']}),
      F('usFuelDiscount','SpeedPAKの燃油割引率',{percent:true,when:['usTransportMode','weight']}),
      F('usDemandPerKg','繁忙期追加金の単価',{unit:'円/kg',note:'登録値229.5円/kg。対象期間・現行単価を確認。適用なしは0。',when:['usTransportMode','weight']}),
      F('usAdditionalJpy','その他の燃油対象追加金',{unit:'円',when:['usTransportMode','weight']}),
      F('usOptionsJpy','燃油対象外オプション',{unit:'円',when:['usTransportMode','weight']}),
      F('usBufferFixed','送料に加える予備費',{unit:'USD',note:'購入者に請求する額へ加算。実費として二重に引きません。'}),
      F('usBufferRate','商品価格に対する予備費',{percent:true}),
      F('usOtherCostJpy','修理・梱包などの追加原価',{unit:'円'}),
    ]},
    { title: '製造原産国・関税', fields: [
      F('usOrigin','製造原産国',{options:[['JP','日本製'],['KR','韓国製'],['TW','台湾製'],['TH','タイ製'],['MY','マレーシア製'],['PH','フィリピン製'],['VN','ベトナム製'],['CN','中国製'],['OTHER','その他（税率を手動確認）'],['UNKNOWN','未確認']],note:'発送国・メーカーの国ではなく、Made in表記等で確認。'}),
      F('usCategory','商品分類',{options:[...Object.entries(data.categories).map(([key,value])=>[key,value.label]),['OTHER','その他・特殊用途（分類の確認が必要）']]}),
      F('usDutyMode','税率の決め方',{options:[['auto','登録済みの原産国・分類から計算'],['manual','確認した合計税率を入力']]}),
      F('usManualDutyRate','確認した合計関税率',{percent:true,when:['usDutyMode','manual']}),
      F('usEntryType','通関方法',{options:[['INFORMAL','簡易通関（通常の少額貨物）'],['FORMAL','正式通関（業者へ確認済み）']],note:'2,500ドル以上の簡易通関は試算を止めます。例外は業者へ確認。'}),
      F('usImportTaxUsd','関税以外の輸入諸税',{unit:'USD'}),
      F('usOtherImportUsd','その他の輸入関連実費',{unit:'USD'}),
    ]},
    { title: '為替・eBay・広告の手数料', fields: [
      F('usdRate','売上の換算レート（送金費用控除前）',{unit:'円/USD',positive:true}),
      F('usFxFee','Payoneer等の送金・為替費用',{percent:true,max:0.99,note:'換算レートが既に費用控除後なら、ここは0%。'}),
      F('usExpenseRate','輸送・DDP費用の換算レート',{unit:'円/USD',positive:true}),
      F('usFvfRate','eBay落札手数料率',{percent:true,note:'初期13.6%は参考値。カテゴリ・ストア契約で変更。'}),
      F('usIntlRate','海外決済手数料率',{percent:true}),
      F('usAdRate','広告料率（広告経由で売れた場合）',{percent:true}),
      F('usOtherFeeRate','その他の販売手数料率',{percent:true}),
      F('usFeeTaxRate','上記販売手数料にかかる消費税率',{percent:true,note:'初期10%。課税対象や請求条件に合わせて調整。'}),
      F('usBuyerTaxRate','購入者の売上税の想定率',{percent:true,note:'手数料計算の基礎だけに加算します。売主の収入には含めません。初期0%は税なしの仮定。'}),
      F('usFixedFee','1注文あたりの固定手数料',{unit:'USD'}),
      F('usSmallThreshold','少額注文の境界（税・送料込）',{unit:'USD'}),
      F('usSmallFixedFee','少額注文の固定手数料',{unit:'USD'}),
      F('usFeeTierUsd','落札手数料の段階境界（税・送料込）',{unit:'USD',positive:true}),
      F('usFeeAboveRate','境界を超えた部分の落札手数料率',{percent:true}),
    ]},
  ];
  const DOMESTIC_GROUP = { title:'国内送料（販売手数料は両方10%固定）', fields:[
    F('domesticYahooShip','ヤフオクの発送送料（出品者負担）',{unit:'円',note:'販売価格から差し引く送料です。負担なしは0円。'}),
    F('domesticMercariShip','メルカリの発送送料（出品者負担）',{unit:'円',note:'販売価格から差し引く送料です。負担なしは0円。'}),
  ]};
  const LEGACY_GROUP = { title:'UKの既存設定', fields:[
    F('gbpRate','1ポンドの換算レート',{unit:'円',positive:true}),
    F('ebayIntlShip','UKの発送費用',{unit:'円'}),
    F('payPalRateUK','UKの既存販売手数料率',{percent:true}),
    F('payPalFixUK','UKの既存固定費',{unit:'GBP'}),
    F('fxFeeUK','UKの為替費用率',{percent:true,max:0.99}),
  ]};
  const FIELDS = [...GROUPS, DOMESTIC_GROUP, LEGACY_GROUP].flatMap(g=>g.fields);
  const PLATFORMS = [
    {key:'ebay',label:'eBay US',currency:'USD',sellField:'sellUSD'},
    {key:'ebayUK',label:'eBay UK',currency:'GBP',sellField:'sellGBP'},
    {key:'yahoo',label:'ヤフオク',currency:'JPY',sellField:'sellYahoo'},
    {key:'mercari',label:'メルカリ',currency:'JPY',sellField:'sellMercari'},
  ];
  function parseNumber(value) {
    if(value===null || value===undefined) return NaN;
    const text=String(value).normalize('NFKC').replace(/[,\s%￥¥＄$£]/g,'');
    return text!=='' && /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ? Number(text) : NaN;
  }
  function fieldError(field,value) {
    if(field.options) return field.options.some(([v])=>v===value)?null:`${field.label}を選択してください。`;
    if(!Number.isFinite(value)||value<0||(field.positive&&value<=0)) return `${field.label}に${field.positive?'0より大きい':'0以上の'}数値を入力してください。`;
    if(value>1e9) return `${field.label}が大きすぎます。`;
    if(field.percent && value>(field.max??1)) return `${field.label}は${(field.max??1)*100}%以下にしてください。`;
    return null;
  }
  function validateSettings(s,groups=GROUPS) {
    return groups.flatMap(g=>g.fields).filter(f=>!f.when||s[f.when[0]]===f.when[1])
      .map(f=>fieldError(f,s[f.key])).filter(Boolean);
  }
  function dutyRate(s) {
    if(s.usOrigin==='UNKNOWN') throw Error('製造原産国を確認してください。未確認のまま税率0%にはしません。');
    if(s.usDutyMode==='manual') return { rate:dec(s.usManualDutyRate), mfn:null, additional:null, hts:'手動確認', manual:true };
    const category=data.categories[s.usCategory], origin=data.origins[s.usOrigin];
    if(!category||!origin) throw Error('この原産国・商品分類は自動判定できません。分類と合計税率を確認してください。');
    const mfn=dec(category.mfn_rate);
    let legacy=dec(0);
    if(s.usOrigin==='CN') {
      const pair=Object.entries(data.legacyChina).find(([hts])=>category.htsus.replaceAll('.','').startsWith(hts.replaceAll('.','')));
      if(!pair) throw Error('中国原産品の旧追加関税を確認できません。');
      legacy=dec(pair[1]);
    }
    const additional=origin.mode==='top_up_to_target' ? D.max(dec(origin.target_total_rate).minus(mfn),0) : dec(origin.additional_rate);
    return {rate:mfn.plus(legacy).plus(additional),mfn,additional,legacy,hts:category.htsus,manual:false};
  }
  function transport(s) {
    if(s.usTransportMode==='total') return {totalJpy:yen(s.usTransportJpy),mode:'合計額入力'};
    const volumetric=dec(s.usLengthCm).times(s.usWidthCm).times(s.usHeightCm).div(5000);
    const chargeable=D.max(volumetric,s.usWeightKg);
    const billed=Object.keys(data.usBaseRates).map(Number).sort((a,b)=>a-b).find(v=>dec(v).gte(chargeable));
    if(billed===undefined) throw Error('重量が登録料金表の範囲外です。輸送費の合計額を入力してください。');
    const base=dec(data.usBaseRates[String(billed)]),demand=yen(dec(billed).times(s.usDemandPerKg));
    const fuelRate=dec(s.usFuelPublished).times(dec(1).minus(s.usFuelDiscount));
    const fuel=yen(base.plus(demand).plus(s.usAdditionalJpy).times(fuelRate));
    return {baseJpy:base,demandJpy:demand,fuelJpy:fuel,fuelRate,billedKg:billed,volumetricKg:volumetric,
      totalJpy:base.plus(demand).plus(s.usAdditionalJpy).plus(fuel).plus(s.usOptionsJpy),mode:'重量・寸法から試算'};
  }
  function ddpCharges(price,rate,s) {
    const rule=data.ddp;
    if(s.usEntryType==='INFORMAL'&&price.gte(rule.entry_type_rule.informal_entry_max_customs_value_usd)) throw Error('商品価格2,500ドル以上は通関方法を配送会社へ確認してください。簡易通関のまま計算しません。');
    const duty=usd(price.times(rate)),importTax=dec(s.usImportTaxUsd),other=dec(s.usOtherImportUsd);
    const taxesJpy=yen(duty.plus(importTax).times(s.usExpenseRate));
    const paidJpy=taxesJpy.isZero()?dec(0):D.max(rule.duty_tax_paid.minimum_jpy,yen(taxesJpy.times(rule.duty_tax_paid.rate)));
    const paidUsd=usd(paidJpy.div(s.usExpenseRate));
    const formal=s.usEntryType==='FORMAL';
    const regulatory=dec(formal?0:rule.regulatory_charges.amount_usd);
    const clearance=dec(formal?rule.clearance_processing.ddp_seller_jpy:0);
    const clearanceUsd=usd(clearance.div(s.usExpenseRate));
    const mpf=formal?usd(D.min(D.max(price.times(rule.merchandise_processing_fee.rate),rule.merchandise_processing_fee.minimum_usd),rule.merchandise_processing_fee.maximum_usd)):dec(0);
    const processingBase=duty.plus(importTax).plus(paidUsd).plus(regulatory).plus(clearanceUsd).plus(mpf).plus(other);
    const processing=usd(processingBase.times(rule.duty_processing_fee.rate));
    return {dutyUsd:duty,paidJpy,paidUsd,regulatoryUsd:regulatory,clearanceJpy:clearance,clearanceUsd,mpfUsd:mpf,processingUsd:processing,
      importTaxUsd:importTax,otherUsd:other,totalUsd:processingBase.plus(processing)};
  }
  function numbers(value) {
    if(Decimal.isDecimal(value)) return value.toNumber();
    if(Array.isArray(value)) return value.map(numbers);
    if(value&&typeof value==='object') return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,numbers(v)]));
    return value;
  }
  function calculateUs(input,settings={}) {
    const s={...DEFAULT_SETTINGS,...settings};
    if(!Number.isFinite(input.cost)||input.cost<0) return {ok:false,error:'仕入価格を0円以上で入力してください。'};
    if(!Number.isFinite(input.sellUSD)||input.sellUSD<=0) return {ok:false,error:'USの商品販売価格を入力してください。送料は含めません。'};
    try {
      const errors=validateSettings(s);if(errors.length) throw Error(errors[0]);
      const price=dec(input.sellUSD),t=transport(s),duty=dutyRate(s),ddp=ddpCharges(price,duty.rate,s);
      const transportUsd=usd(t.totalJpy.div(s.usExpenseRate));
      const buffer=usd(dec(s.usBufferFixed).plus(price.times(s.usBufferRate)));
      const recommended=usd(transportUsd.plus(ddp.totalUsd).plus(buffer));
      const shipping=s.usShippingMode==='auto'?recommended:dec(s.usManualShippingUsd);
      const gross=price.plus(shipping),buyerTax=gross.times(s.usBuyerTaxRate),feeBase=gross.plus(buyerTax);
      const fixed=feeBase.lte(s.usSmallThreshold)?dec(s.usSmallFixedFee):dec(s.usFixedFee);
      const fvf=D.min(feeBase,s.usFeeTierUsd).times(s.usFvfRate).plus(D.max(feeBase.minus(s.usFeeTierUsd),0).times(s.usFeeAboveRate)).plus(fixed);
      const intl=feeBase.times(s.usIntlRate),ad=feeBase.times(s.usAdRate),otherFee=feeBase.times(s.usOtherFeeRate);
      const feeTax=fvf.plus(intl).plus(ad).plus(otherFee).times(s.usFeeTaxRate);
      const feeTotal=fvf.plus(intl).plus(ad).plus(otherFee).plus(feeTax);
      const receiptRate=dec(s.usdRate).times(dec(1).minus(s.usFxFee));
      const receipt=gross.minus(feeTotal).times(receiptRate);
      const ddpJpy=yen(ddp.totalUsd.times(s.usExpenseRate));
      const expenses=dec(input.cost).plus(t.totalJpy).plus(ddpJpy).plus(s.usOtherCostJpy);
      const profit=receipt.minus(expenses),revenueJpy=gross.times(s.usdRate);
      return numbers({ok:true,profit,margin:input.cost>0?profit.div(input.cost).times(100):null,
        salesMargin:profit.div(revenueJpy).times(100),shippingUsd:shipping,recommendedShippingUsd:recommended,
        transport:t,ddp,dutyRate:duty.rate,hts:duty.hts,manualDuty:duty.manual,bufferUsd:buffer,grossUsd:gross,
        buyerTaxUsd:buyerTax,feeBaseUsd:feeBase,fvfUsd:fvf,intlUsd:intl,adUsd:ad,otherFeeUsd:otherFee,feeTaxUsd:feeTax,
        feeTotalUsd:feeTotal,receiptRate,receiptJpy:receipt,ddpJpy,totalExpensesJpy:expenses,revenueJpy,
        shippingShortfallUsd:D.max(transportUsd.plus(ddp.totalUsd).minus(shipping),0)});
    } catch(error) { return {ok:false,error:error.message}; }
  }
  function legacy(input,s,key) {
    const sell=input[PLATFORMS.find(p=>p.key===key).sellField];
    if(key==='ebayUK') return (sell-(sell*s.payPalRateUK+s.payPalFixUK))*(s.gbpRate*(1-s.fxFeeUK))-input.cost-s.ebayIntlShip;
    return null;
  }
  function calculateDomestic(input,s,key) {
    const price=input[key==='yahoo'?'sellYahoo':'sellMercari'];
    const field=DOMESTIC_GROUP.fields[key==='yahoo'?0:1];
    const error=fieldError(field,s[field.key]);
    if(error)return {ok:false,error};
    const fee=dec(price).times('0.10'),shipping=dec(s[field.key]);
    const profit=dec(price).minus(fee).minus(input.cost).minus(shipping);
    return numbers({ok:true,profit,feeJpy:fee,feeRate:dec('.10'),shippingJpy:shipping,saleJpy:dec(price),costJpy:dec(input.cost)});
  }
  function calcAll(input,settings) {
    const s={...DEFAULT_SETTINGS,...settings},costValid=Number.isFinite(input.cost)&&input.cost>=0;
    return PLATFORMS.map(p=>{
      let profit=null,detail=null,error=null;
      if(costValid&&Number.isFinite(input[p.sellField])&&input[p.sellField]>0) {
        if(p.key==='ebay') {detail=calculateUs(input,s);if(detail.ok)profit=detail.profit;else error=detail.error;}
        else if(p.key==='yahoo'||p.key==='mercari') {detail=calculateDomestic(input,s,p.key);if(detail.ok)profit=detail.profit;else error=detail.error;}
        else {const issues=validateSettings(s,[LEGACY_GROUP]);if(issues.length)error=issues[0];else profit=legacy(input,s,p.key);}
      }
      if(!Number.isFinite(profit))profit=null;
      return {...p,profit,margin:profit!==null&&input.cost>0?profit/input.cost*100:null,detail,error};
    });
  }
  function findBest(results) { return results.filter(r=>Number.isFinite(r.profit)).reduce((a,b)=>!a||b.profit>a.profit?b:a,null); }
  const api={DEFAULT_SETTINGS,PLATFORMS,GROUPS,DOMESTIC_GROUP,LEGACY_GROUP,FIELDS,parseNumber,fieldError,validateSettings,calculateUs,calcAll,findBest,data};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.Profit=api;
})(typeof globalThis!=='undefined'?globalThis:this);
