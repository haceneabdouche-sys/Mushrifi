'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const file='android/app/src/main/assets/index.html';
const html=fs.readFileSync(file,'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
assert.ok(scripts.length>0,'the Android WebView page contains an inline application script');
const inline=scripts.map(match=>match[1]).find(source=>source.trim().length>0);
assert.ok(inline,'the application script is not empty');
assert.ok(inline.length>10000,'the full application logic is included in the checked asset');
new vm.Script(inline,{filename:file});
console.log('PASS: the complete inline Mushrifi application script parses without JavaScript syntax errors.');
