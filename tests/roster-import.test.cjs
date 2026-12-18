const assert=require('node:assert/strict');
const roster=require('../android/app/src/main/assets/roster-import.js');
const headers=['رقم التعريف','اللقب','الاسم','الجنس','السنة الدراسية','الشعبة','القسم','نظام التمدرس','تاريخ الميلاد','مكان الميلاد','الجنسية','العنوان','اسم الولي','رقم هاتف الولي','الحالة','ملاحظات'];
const rows=[headers];
for(let i=1;i<=558;i++)rows.push(['TEST'+String(i).padStart(6,'0'),'لقب'+i,'اسم'+i,i%2?'ذكر':'أنثى','أولى','جذع مشترك علوم وتكنولوجيا',String(i%7+1),'خارجي','01/01/2012','المدية','جزائرية','عنوان اختبار','ولي'+i,'0550000000','متمدرس','بيانات وهمية']);
const result=roster.parseRows(rows);
assert.equal(result.totalRows,558);
assert.equal(result.validRows,558);
assert.equal(result.issues.length,0);
assert.equal(result.classes.length,7);
assert.equal(result.records[0].identityNumber,'TEST000001');
assert.equal(result.records[0].sectionNumber,'2');
assert.equal(result.records[0].phone,'0550000000');
assert.equal(result.records[0].birthDate,'2012-01-01','DD/MM/YYYY workbook dates become HTML date values');
assert.equal(roster.normalizeBirthDate('2012-02-29'),'2012-02-29');
assert.equal(roster.normalizeBirthDate('31/02/2012'),'31/02/2012','invalid dates are not silently rewritten');
assert.equal(roster.normalizeBirthDate(''),'');
const duplicate=roster.parseRows([headers,rows[1],rows[1]]);
assert.equal(duplicate.validRows,1);
assert.equal(duplicate.issues.length,1);
assert.equal(duplicate.issues[0].kind,'duplicate');
const missing=roster.parseRows([headers,rows[1].map((v,i)=>i===0?'':v)]);
assert.equal(missing.validRows,0);
assert.equal(missing.issues[0].kind,'missing');
assert.equal(roster.normalizeIdentity(' ٠٠١٢-٣٤ '),'001234');
// Student count is data-driven: verify small and larger workbooks without a fixed limit.
for (const count of [1, 37, 1200]) {
 const variableRows=[headers];
 for(let i=1;i<=count;i++) variableRows.push(['VAR'+String(i).padStart(6,'0'),'لقب'+i,'اسم'+i,'ذكر','ثانية','رياضيات','3','','','','','','','','','']);
 const variableResult=roster.parseRows(variableRows);
 assert.equal(variableResult.totalRows,count,`total rows for ${count}`);
 assert.equal(variableResult.validRows,count,`valid rows for ${count}`);
 assert.equal(variableResult.issues.length,0,`issues for ${count}`);
}
const mockXLSX={utils:{sheet_to_json:(sheet)=>sheet}};
const wb={SheetNames:['ورقة1','قائمة التلاميذ'],Sheets:{'ورقة1':[['wrong']], 'قائمة التلاميذ':rows}};
assert.equal(roster.readWorkbook(mockXLSX,wb).sheetName,'قائمة التلاميذ');
assert.throws(()=>roster.readWorkbook(mockXLSX,{SheetNames:['A','B'],Sheets:{A:rows,B:rows}}),/اختر ورقة/);
console.log('Roster parser tests passed: variable row counts (1, 37, 558, 1200), 16-column mapping, classes, Arabic ID normalization, duplicates, missing fields, and sheet selection.');
