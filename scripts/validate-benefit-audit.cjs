const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root=path.join(__dirname,'..');
const dir=path.join(root,'docs','benefit-audits');
const required=['official_sources','official_text_archive','embedded_images','old_new_diff','merchant_rates_exclusions','official_examples_tests','unknowns_flagged','regression_tests','independent_review'];
const text=v=>typeof v==='string'&&v.trim().length>0;
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const https=v=>{try{return new URL(v).protocol==='https:'}catch{return false}};
function validate(record, config, evidenceExists=()=>true, options={}){
  const errors=[];
  const check=(ok,msg)=>{if(!ok)errors.push(msg)};
  check(record.schema_version===1,'schema_version');
  const card=(config.cards||[]).find(c=>c.card_id===record.card_id);
  check(Boolean(card),'unknown card_id');
  check(date(record.checked_on),'checked_on');
  check(date(record.period?.from)&&date(record.period?.until)&&record.period.from<=record.period.until,'period');
  const pendingReview=options.preReview===true&&record.status==='ready_for_review'&&record.checklist?.independent_review==='pending';
  check(record.status==='complete'||pendingReview,'status must be complete (or ready_for_review in explicit PR pre-review mode)');
  if(!pendingReview){
    check(text(record.reviewer)&&!/^未|^unknown|^pending/i.test(record.reviewer),'independent reviewer required');
    check(date(record.reviewed_on)&&date(record.checked_on)&&record.reviewed_on>=record.checked_on,'reviewed_on');
  }
  for(const key of required)check(record.checklist?.[key]==='complete'||(pendingReview&&key==='independent_review'),'checklist: '+key);
  const scope=card?.audit_scope;
  const pdfAccepted=scope?.accept_pdf_visible_images===true&&scope?.period?.from===record.period?.from&&scope?.period?.until===record.period?.until&&date(scope.approved_on)&&
    (record.scope_decisions||[]).some(d=>d.id==='pdf_evidence'&&d.status==='accepted'&&text(d.approved_by)&&d.approved_on===scope.approved_on&&text(d.scope));
  if(record.image_inventory_scope==='pdf_visible')check(pdfAccepted,'PDF image scope lacks explicit approval');
  const sources=Array.isArray(record.sources)?record.sources:[];
  check(sources.length>0,'sources missing');
  const ids=new Set();
  for(const s of sources){
    check(text(s.id)&&!ids.has(s.id),'duplicate/missing source id');ids.add(s.id);
    check(https(s.url)&&text(s.section)&&text(s.retrieval),'source metadata: '+s.id);
    check(s.status==='complete','source not complete: '+s.id);
    check(text(s.archive)&&evidenceExists(s.archive),'source evidence missing: '+s.id);
  }
  check(record.image_inventory_complete===true||(pdfAccepted&&record.image_inventory_scope==='pdf_visible'),'image inventory incomplete');
  check(Array.isArray(record.images),'images array required');
  for(const i of record.images||[]){
    check(https(i.url)&&text(i.name)&&text(i.section)&&text(i.retrieval),'image metadata: '+i.name);
    const verified=i.status==='complete'&&['decorative','benefit_text','other_reviewed'].includes(i.classification);
    const accepted=pdfAccepted&&record.image_inventory_scope==='pdf_visible'&&i.status==='accepted_pdf'&&i.classification==='pdf_category_icon';
    check(verified||accepted,'image not verified: '+i.name);
    check(text(i.evidence)&&evidenceExists(i.evidence)&&text(i.review_notes),'image evidence/review missing: '+i.name);
  }
  if(!record.images?.length)check(text(record.no_images_reason),'explain why no images');
  check(Array.isArray(record.findings)&&record.findings.length>0,'findings missing');
  for(const f of record.findings||[]){
    check(ids.has(f.source)&&text(f.section)&&text(f.summary)&&text(f.code)&&text(f.test)&&f.status==='complete','finding incomplete: '+f.id);
  }
  check(Array.isArray(record.open_issues),'open_issues array required');
  for(const i of record.open_issues||[])check(i.status==='resolved'&&text(i.resolution),'unresolved: '+i.id);
  check(Array.isArray(record.official_examples)&&record.official_examples.length>0,'official example review missing');
  for(const e of record.official_examples||[])check(ids.has(e.source)&&text(e.section)&&text(e.test)&&((e.status==='complete'&&text(e.summary))||(e.status==='not_applicable'&&text(e.reason))),'official example incomplete');
  check(record.regression?.status==='complete'&&/^[0-9a-f]{40}$/.test(record.regression?.tested_commit||'')&&https(record.regression?.run_url),'regression evidence missing');
  return errors;
}
function exists(rel){if(!text(rel)||path.isAbsolute(rel))return false;const p=path.resolve(root,rel);return p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()}
function main(){
  const config=JSON.parse(fs.readFileSync(path.join(root,'credit-card-update-config.json'),'utf8'));
  const errors=[];
  const files=fs.readdirSync(dir).filter(n=>n.endsWith('.json'));
  if(!files.length)errors.push('No audit records');
  for(const name of files){
    const record=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
    for(const e of validate(record,config,exists,{preReview:process.argv.includes('--pre-review')}))errors.push(name+': '+e);
  }
  if(process.env.AUDIT_BASE_SHA){
    const changed=execFileSync('git',['diff','--name-only',process.env.AUDIT_BASE_SHA,'HEAD'],{cwd:root,encoding:'utf8'}).trim().split('\n');
    const benefit=changed.some(p=>['cards.js','cardBenefitOverrides.js','app.js','credit-card-update-config.json'].includes(p));
    if(benefit&&!changed.some(p=>p.startsWith('docs/benefit-audits/')&&p.endsWith('.json')))errors.push('Benefit changes require an updated audit record');
  }
  if(errors.length){console.error('Benefit data audit BLOCKED:\n'+errors.map(e=>' - '+e).join('\n'));process.exitCode=1;}
  else console.log(process.argv.includes('--pre-review')?'Benefit data audit: evidence ready for human review; NOT final approval.':'Benefit data audit: complete record and reviewer fields verified; human truthfulness is not automatically verified.');
}
module.exports={validate};
if(require.main===module)main();
