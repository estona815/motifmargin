// Run node placement.test.cjs next to placement.html. Generated with OpenAI Codex.
const assert=require('node:assert/strict')
const text=require('node:fs').readFileSync(__dirname+'/placement.html','utf8')
const place=require('node:vm').runInNewContext(text.slice(text.indexOf('function place('),text.indexOf('function draw('))+';place',{}, {timeout:500})
// Walk the actual motif centers for every possible leading trim, in hundredths.
const possible=new Map(),fitting=[]
for(let trim=0;trim<3200;trim++){
  let center=1376
  while(center<trim+500)center+=3200
  const depth=center-trim-500
  possible.set(depth,trim)
  if(trim+32000<=34000)fitting.push(depth)
}
assert.equal(possible.size,3200)
assert.equal(fitting.length,2001)
for(const [d,trim] of possible){
  // Ascending trim order breaks ties.
  const nearest=fitting.reduce((best,x)=>Math.abs(x-d)<Math.abs(best-d)?x:best)
  assert.deepEqual({...place(d)},{trim,second:trim+16000,end:trim+32000,nearest})
}
console.log('All 3200 positions agree, 2001 fit.')
