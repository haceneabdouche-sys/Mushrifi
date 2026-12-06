const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const start=html.indexOf('function parseMushrifiDatabase(raw){');
const end=html.indexOf('let db;',start);
assert.notEqual(start,-1,'safe database parser must exist');
assert.notEqual(end,-1,'database initialization must follow safe parser');
const context={};
vm.createContext(context);
vm.runInContext(html.slice(start,end),context);

const valid=JSON.parse(JSON.stringify(context.parseMushrifiDatabase(JSON.stringify({
 students:[{id:'s1'}],attendance:[],documents:[],violations:[],settings:{school:'مدرسة'}
}))));
assert.equal(valid.students.length,1);
assert.equal(valid.settings.school,'مدرسة');

const legacy=context.parseMushrifiDatabase(JSON.stringify({students:[{id:'old'}]}));
assert.equal(legacy.students.length,1);
assert.deepEqual(JSON.parse(JSON.stringify(legacy.attendance)),[]);
assert.deepEqual(JSON.parse(JSON.stringify(legacy.documents)),[]);
assert.deepEqual(JSON.parse(JSON.stringify(legacy.violations)),[]);

for(const raw of [
 '{broken json',
 '[]',
 'null',
 JSON.stringify({students:{not:'an array'}}),
 JSON.stringify({attendance:'corrupt'}),
 JSON.stringify({documents:{}}),
 JSON.stringify({violations:4}),
 JSON.stringify({settings:null}),
 JSON.stringify({settings:[]})
]){
 assert.throws(()=>context.parseMushrifiDatabase(raw),
  'malformed or structurally invalid data must be rejected instead of silently replaced with empty arrays');
}

const initStart=html.indexOf('const legacyJson=localStorage.getItem(DBKEY);');
const initEnd=html.indexOf('if(isAndroidApp&&legacyJson){',initStart);
assert.notEqual(initStart,-1);
assert.notEqual(initEnd,-1);
const init=html.slice(initStart,initEnd);
assert.match(init,/try\{db=parseMushrifiDatabase\(nativeJson\|\|legacyJson\|\|EMPTY_DB\);\}/,
 'native or legacy data must pass validation before app initialization');
assert.match(init,/توقّف مُشرِفي لحماية بياناتك/,
 'corrupt data must show a clear protective screen');
assert.match(init,/لم ينشئ قاعدة فارغة ولم يحفظ فوق الملف الأصلي/,
 'the error screen must explicitly confirm no empty replacement was saved');

console.log('PASS: malformed database payloads are rejected safely without replacing original data.');

const startup=html.slice(html.indexOf("const DBKEY='mushrifi_v1';"),html.indexOf('const $=s=>document.querySelector'));
const empty=JSON.stringify({students:[],attendance:[]});
const roster=JSON.stringify({students:Array.from({length:152},(_,i)=>({id:'synthetic-'+i})),attendance:[{student:'synthetic-0'}]});
function boot(initialNative,initialLegacy,{writeOk=true,readback=true}={}){
 let native=initialNative,legacy=initialLegacy,saves=0,removals=0;
 const bridge={loadDatabase:()=>native,saveDatabase(value){saves++;if(writeOk&&readback)native=value;return writeOk;}};
 const sandbox=vm.createContext({window:{AndroidBridge:bridge},AndroidBridge:bridge,
  document:{body:{innerHTML:''}},localStorage:{getItem:()=>legacy,removeItem(){removals++;legacy=null;}}});
 let error;
 try{vm.runInContext(startup,sandbox);}catch(e){error=e;}
 return {error,screen:sandbox.document.body.innerHTML,legacy,native,saves,removals,
  students:error?undefined:vm.runInContext('db.students.length',sandbox)};
}
const conflict=boot(empty,roster);
assert.match(conflict.error?.message||'',/migration blocked/);
assert.match(conflict.screen,/لم تُحذف النسخة القديمة/);
assert.equal(conflict.legacy,roster);
assert.equal(conflict.native,empty);
assert.equal(conflict.saves,0);
assert.equal(conflict.removals,0);
assert.match(boot(JSON.stringify({students:[],attendance:[{id:'new'}]}),roster).error?.message||'',/migration blocked/);
assert.match(boot(empty,'{broken').error?.message||'',/migration blocked/);
assert.match(boot(empty,JSON.stringify({students:[],followups:[{id:'historic'}]})).error?.message||'',/migration blocked/);
const migrated=boot(null,roster);
assert.equal(migrated.students,152);
assert.equal(migrated.native,roster);
assert.equal(migrated.saves,1);
assert.equal(migrated.removals,1);
for(const options of [{writeOk:false},{readback:false}]){
 const failed=boot(null,roster,options);
 assert.match(failed.error?.message||'',/migration blocked/);
 assert.equal(failed.legacy,roster);
 assert.equal(failed.removals,0);
}
const matching=boot(roster,roster);
assert.equal(matching.saves,0);
assert.equal(matching.removals,1);
const divergent=boot(JSON.stringify({students:[{id:'newer'}]}),roster);
assert.equal(divergent.students,1);
assert.equal(divergent.legacy,roster);
assert.equal(divergent.removals,0);
for(const native of [null,empty]){
 const fresh=boot(native,null);
 assert.equal(fresh.students,0);
 assert.equal(fresh.saves,0);
 assert.equal(fresh.removals,0);
}
const saveSource=html.slice(html.indexOf('const save=(options={})=>{'),html.indexOf('function readStoredRecoverySnapshot(){'));
assert.doesNotMatch(saveSource,/removeItem\(DBKEY\)/,'normal saves must preserve any divergent legacy copy');
console.log('PASS: native/legacy conflict retains original data, migration requires successful readback, and a fresh install still opens.');

// Compile and execute the real LocalDb read/write methods with in-memory Android
// shims. This checks the state machine, not Android SQLite/Keystore integration.
const {mkdtempSync,writeFileSync,rmSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {tmpdir}=require('node:os');
const path=require('node:path');
const mainActivity=fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/MainActivity.java','utf8');
const dbStart=mainActivity.indexOf('private static class LocalDb extends SQLiteOpenHelper');
const dbEnd=mainActivity.indexOf('synchronized boolean restoreSafely(String json)',dbStart);
assert.ok(dbStart>=0&&dbEnd>dbStart);
const localDb=mainActivity.slice(dbStart,dbEnd);
const javaSource=`
import java.io.*;
import java.util.*;
public class MissingMainRecordHarness {
    static boolean key, decryptFailure;
    static int encryptionCalls;
    static boolean hasDataEncryptionKey() { return key; }
    static String encryptData(String value) { encryptionCalls++; key = true; return "enc:" + value; }
    static String decryptData(String value) throws IOException {
        if (decryptFailure) throw new IOException("invalid key");
        return value.startsWith("enc:") ? value.substring(4) : value;
    }

    static class android {
        static class util { static class Log {
            static void e(String t,String m,Throwable e) {}
            static void w(String t,String m,Throwable e) {}
        }}
        static class content {
            static class ContentValues {
                final Map<String,Object> items = new HashMap<>();
                void put(String k,Object v) { items.put(k,v); }
            }
            static class SharedPreferences {
                final Map<String,Object> items = new HashMap<>();
                boolean getBoolean(String k,boolean def) { return (boolean) items.getOrDefault(k,def); }
                long getLong(String k,long def) { return (long) items.getOrDefault(k,def); }
                SharedPreferences edit() { return this; }
                SharedPreferences putBoolean(String k,boolean v) { items.put(k,v); return this; }
                void apply() {}
            }
        }
    }
    static class Context {
        static final int MODE_PRIVATE=0;
        final SQLiteDatabase db = new SQLiteDatabase();
        final Map<String,android.content.SharedPreferences> preferences = new HashMap<>();
        boolean exists;
        int opens;
        Context getApplicationContext() { return this; }
        File getDatabasePath(String name) { return new File(name) {
            @Override public boolean exists() { return Context.this.exists; }
        }; }
        android.content.SharedPreferences getSharedPreferences(String name,int mode) {
            return preferences.computeIfAbsent(name, k -> new android.content.SharedPreferences());
        }
    }
    static class SQLiteOpenHelper {
        final Context c;
        SQLiteOpenHelper(Context c,String name,Object factory,int version) { this.c=c; }
        public void onCreate(SQLiteDatabase db) {}
        public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion) {}
        SQLiteDatabase getReadableDatabase() { c.exists=true; c.opens++; return c.db; }
        SQLiteDatabase getWritableDatabase() { return getReadableDatabase(); }
    }
    static class Cursor implements AutoCloseable {
        final String value;
        Cursor(String value) { this.value=value; }
        boolean moveToFirst() { return value!=null; }
        String getString(int i) { return value; }
        public void close() {}
    }
    static class SQLiteDatabase {
        static final int CONFLICT_REPLACE=5;
        String main, recovery;
        String oldMain, oldRecovery;
        boolean successful;
        int inserts;
        void execSQL(String sql) {}
        Cursor rawQuery(String sql,Object arg) {
            return new Cursor(sql.contains("recovery_snapshot") ? recovery : main);
        }
        void beginTransaction() { successful=false; oldMain=main; oldRecovery=recovery; }
        void setTransactionSuccessful() { successful=true; }
        void endTransaction() { if (!successful) { main=oldMain; recovery=oldRecovery; } }
        long insertWithOnConflict(String table,Object x,android.content.ContentValues values,int algo) {
            inserts++; main=(String)values.items.get("json"); return 1;
        }
        void delete(String table,String where,Object arg) { recovery=null; }
    }
    ${localDb}
    }
    static void check(boolean ok,String message) { if(!ok) throw new AssertionError(message); }
    public static void main(String[] args) {
        final String error="!MUSHRIFI_DB_ERROR!";
        Context initial = new Context();
        LocalDb db = new LocalDb(initial);
        check(db.read()==null,"a fresh database can start");
        key=true; initial.db.recovery="first-use snapshot";
        check(db.write("first",false),"fresh session can save its first record after taking an undo snapshot");
        check("first".equals(db.read()),"existing database remains readable");
        check(db.write("second",false),"existing data remain writable");
        initial.db.main=null;
        int oldCalls=encryptionCalls;
        check(!db.write("empty"),"missing main record must block a subsequent save");
        check(initial.db.main==null&&initial.db.recovery!=null&&oldCalls==encryptionCalls,"blocked write cannot replace or erase");
        key=false;
        check(error.equals(new LocalDb(initial).read()),"marker survives a restart and missing key");
        initial.exists=false;
        int oldOpens=initial.opens;
        check(error.equals(new LocalDb(initial).read())&&initial.opens==oldOpens,"known missing file is not recreated");

        Context legacy = new Context(); legacy.exists=true;
        legacy.db.main="enc:known-data"; key=true;
        LocalDb badRead=new LocalDb(legacy); decryptFailure=true;
        check(error.equals(badRead.read()),"bad encryption blocks open");
        check(!badRead.write("empty")&&oldCalls==encryptionCalls,"blocked read prevents a later overwrite");
        decryptFailure=false;
        check("known-data".equals(badRead.read()),"a verified subsequent read unblocks normal writes");
        check(badRead.write("recovered",false),"valid existing row accepts normal save");
        Context oldKey = new Context(); oldKey.exists=true; key=true;
        check(error.equals(new LocalDb(oldKey).read()),"older installs are protected by an existing key");
        Context undoOnly = new Context(); undoOnly.exists=true; key=false; undoOnly.db.recovery="preserve";
        check(error.equals(new LocalDb(undoOnly).read()),"recovery row alone blocks an empty start");
        Context backupOnly=new Context(); backupOnly.exists=true;
        backupOnly.getSharedPreferences("mushrifi_backup_status",0).items.put("last_verified_backup",1L);
        check(error.equals(new LocalDb(backupOnly).read()),"verified backup marker alone blocks an empty start");
        System.out.println("PASS: compiled native read/write paths preserve recovery when the main record is missing.");
    }
}
`;
const dir=mkdtempSync(path.join(tmpdir(),'mushrifi-missing-db-'));
try {
  const javaFile=path.join(dir,'MissingMainRecordHarness.java');
  writeFileSync(javaFile,javaSource);
  execFileSync('java',['-m','jdk.compiler/com.sun.tools.javac.Main','-d',dir,javaFile],{stdio:'inherit'});
  execFileSync('java',['-cp',dir,'MissingMainRecordHarness'],{stdio:'inherit'});
} finally { rmSync(dir,{recursive:true,force:true}); }
