const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validate}=require('../scripts/validate-benefit-audit.cjs');
const config={cards:[{card_id:'example'}]};
function complete(){return {schema_version:1,card_id:'example',period:{from:'2027-01-01',until:'2027-06-30'},checked_on:'2026-12-15',reviewed_on:'2026-12-16',status:'complete',reviewer:'reviewer-example',sources:[{id:'bank',url:'https://example.com/terms',section:'terms',retrieval:'reviewed',status:'complete',archive:'evidence/terms.md'}],images:[{name:'test.svg',url:'https://example.com/test.svg',section:'terms',retrieval:'rendered',status:'complete',classification:'decorative',evidence:'evidence/image.png',review_notes:'no terms'}],image_inventory_complete:true,checklist:Object.fromEntries(['official_sources','official_text_archive','embedded_images','old_new_diff','merchant_rates_exclusions','official_examples_tests','unknowns_flagged','regression_tests','independent_review'].map(k=>[k,'complete'])),findings:[{id:'one',source:'bank',section:'terms',summary:'rate',code:'cards.js',test:'rate example',status:'complete'}],open_issues:[],official_examples:[{source:'bank',section:'terms',summary:'example',test:'rate example',status:'complete'}],regression:{status:'complete',tested_commit:'a'.repeat(40),run_url:'https://github.com/example/repo/actions/runs/1'}}}
test('audit accepts structurally complete evidence',()=>assert.deepEqual(validate(complete(),config),[]));
test('audit rejects unviewed SVG, incomplete inventory, unresolved exclusions and missing archive',()=>{const r=complete();r.images[0].status='blocked';r.image_inventory_complete=false;r.sources[0].archive=null;r.open_issues=[{id:'exclusion',status:'open'}];const e=validate(r,config);for(const s of ['image not verified','image inventory incomplete','source evidence missing','unresolved: exclusion'])assert.ok(e.some(x=>x.includes(s)),s)});
test('audit rejects status-only approval or absent evidence files',()=>{const r=complete();r.checklist.independent_review='blocked';r.reviewed_on='';assert.ok(validate(r,config,()=>false).length>=4)});
test('audit rejects an incomplete record even if a reviewer changes the overall status',()=>{const r=complete();r.sources[0].status='partial';r.checklist.embedded_images='blocked';r.images[0].classification='unknown';assert.ok(validate(r,config).some(e=>e.includes('source not complete')));assert.ok(validate(r,config).some(e=>e.includes('image not verified')))});

test('pre-review readiness is distinct from final approval',()=>{
  const r=complete();r.status='ready_for_review';r.checklist.independent_review='pending';r.reviewer='未完成';delete r.reviewed_on;
  assert.ok(validate(r,config).length>0);
  assert.deepEqual(validate(r,config,()=>true,{preReview:true}),[]);
  r.open_issues=[{id:'unresolved',status:'open'}];
  assert.ok(validate(r,config,()=>true,{preReview:true}).some(e=>e.includes('unresolved')));
});
test('PDF alternative requires explicit card and period approval; does not accept unknown raw images silently',()=>{
  const r=complete();r.image_inventory_complete=false;r.image_inventory_scope='pdf_visible';
  r.images[0].status='accepted_pdf';r.images[0].classification='pdf_category_icon';
  r.scope_decisions=[{id:'pdf_evidence',status:'accepted',approved_by:'user',approved_on:'2026-12-17',scope:'PDF visible images only'}];
  assert.ok(validate(r,config).some(e=>e.includes('PDF image scope')));
  const scoped={cards:[{card_id:'example',audit_scope:{accept_pdf_visible_images:true,approved_on:'2026-12-17',period:r.period}}]};
  assert.deepEqual(validate(r,scoped),[]);
  r.images[0].status='blocked';assert.ok(validate(r,scoped).some(e=>e.includes('image not verified')));
});
