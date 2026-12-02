/** Called inside the authenticated API's script lock. */
function timoLedger_(ss, body) {
  const headers=['id','date','category','item','amount','notes','updatedAt'];
  const e=body.expense||{};
  if(body.action==='saveExpense'){
    if(typeof e.id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(e.id))throw Error('支出編號格式錯誤');
    if(typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!Number.isFinite(Date.parse(e.date))||new Date(e.date).toISOString().slice(0,10)!==e.date)throw Error('支出日期不正確');
    if(!['材料','包材','設備','運費','其他'].includes(e.category))throw Error('支出分類不正確');
    if(typeof e.item!=='string'||!e.item.trim()||e.item.length>100||typeof e.notes!=='string'||e.notes.length>500)throw Error('請填寫支出項目，並確認欄位長度');
    if(!Number.isSafeInteger(e.amount)||e.amount<0)throw Error('支出金額須為零或正整數');
  }
  let sheet=ss.getSheetByName('Expenses');
  if(!sheet){sheet=ss.insertSheet('Expenses');sheet.appendRow(headers);sheet.setFrozenRows(1)}
  if(headers.some((h,i)=>sheet.getRange(1,1,1,headers.length).getValues()[0][i]!==h))throw Error('Expenses 標題不符，請先檢查試算表');
  const rows=sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,headers.length).getValues():[];
  if(body.action==='listExpenses')return {ok:true,expenses:rows.filter(r=>r[0]).map(r=>Object.fromEntries(headers.map((h,i)=>[h,h==='amount'?Number(r[i]):cellValue(h,r[i])])))};
  const index=rows.findIndex(r=>r[0]===e.id);
  const previous=index>=0?cellValue('updatedAt',rows[index][6]):'';
  if(index>=0&&(!e.updatedAt||e.updatedAt!==previous))throw Error('此筆支出已有更新，請重新整理並重新開啟後再修改');
  if(index<0&&e.updatedAt)throw Error('原支出不存在，請先重新整理');
  const updatedAt=new Date(Math.max(Date.now(),(Date.parse(previous)||0)+1)).toISOString();
  const safe=v=>/^[\s\u0000-\u001f]*[=+\-@]/.test(v)?"'"+v:v;
  const row=[e.id,e.date,e.category,safe(e.item),e.amount,safe(e.notes),updatedAt];
  const target=index>=0?index+2:sheet.getLastRow()+1;
  sheet.getRange(target,2).setNumberFormat('@');
  sheet.getRange(target,1,1,headers.length).setValues([row]);
  SpreadsheetApp.flush();
  return {ok:true,id:e.id,updatedAt};
}

function timoCheckLedger(){const result=timoLedger_(SpreadsheetApp.getActiveSpreadsheet(),{action:'listExpenses'});console.log('Ledger storage ready; records='+result.expenses.length);}
