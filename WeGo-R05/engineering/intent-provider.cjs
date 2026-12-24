// Local deterministic parseGolf provider. No network, no paid model.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const text=fs.readFileSync(path.join(__dirname,'../src/intent.js'),'utf8');
class LocalRules {
 id(){return 'wego-local-rule-parser';}
 async callApi(prompt){const c=vm.createContext({});vm.runInContext(text,c);return {output:JSON.stringify(vm.runInContext('parseGolf('+JSON.stringify(prompt)+')',c))};}
}
module.exports=LocalRules;
