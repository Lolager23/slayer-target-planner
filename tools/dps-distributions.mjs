import {readFile} from 'node:fs/promises';

// Keep the pinned upstream tree intact. Fail at build time if an upstream
// update changes the operations that these equivalent shortcuts replace.
function replaceOnce(source,from,to){
 const parts=source.split(from);
 if(parts.length!==2)throw Error('Review DPS optimisation for '+from.slice(0,65));
 return parts.join(to);
}
export const distributionOptimisations={
 name:'compact-hit-distributions',
 setup(build){
  build.onLoad({filter:/[/\\]PlayerVsNPCCalc\.ts$/},async ({path})=>{
   let source=(await readFile(path,'utf8')).replaceAll('\r\n','\n');
   // With no NPC effects the transformer returns the original splat with
   // probability 1. Still merge duplicates and remove zero-probability hits.
   source=replaceOnce(source,'this.npcTransformCache[styleType!] = transformer;',
    'if (!relevantEffects.length) Object.assign(transformer, { identity: true });\n    this.npcTransformCache[styleType!] = transformer;');
   source=replaceOnce(source,'const npcDist = attackerDist.transform(this.applyNpcTransforms(styleType));',
    'const effect = this.applyNpcTransforms(styleType);\n    const npcDist = effect.identity ? attackerDist.flatten() : attackerDist.transform(effect);');
   // Accurate zeros become ones. A deterministic transform needs no
   // per-splat probability products or Cartesian products of singleton sets.
   source=replaceOnce(source,`dist = dist.transform(
        (h) => HitDistribution.single(1.0, [new Hitsplat(Math.max(h.damage, 1))]),
        { transformInaccurate: false },
      );`,`dist = dist.map(d => new HitDistribution(d.hits.map(hit => new WeightedHit(
        hit.probability, hit.hitsplats.map(h => h.accurate && h.damage < 1 ? new Hitsplat(1) : h)
      ))).flatten());`);
   return {contents:source,loader:'ts'};
  });
  build.onLoad({filter:/[/\\]HitDist\.ts$/},async ({path})=>{
   const source=(await readFile(path,'utf8')).replaceAll('\r\n','\n');
   // For single splats the upstream hash is exactly 2*damage + accuracy.
   // Preserve insertion and summation order. Mixed and multi-splat hits
   // keep upstream BigInt hashing, including its original grouping rules.
   const contents=replaceOnce(source,'public flatten(): HitDistribution {',`public flatten(): HitDistribution {
    if (this.hits.every(h => h.hitsplats.length === 1 && Number.isSafeInteger(h.hitsplats[0].damage * 2))) {
      const merged = new Map<number, WeightedHit>();
      for (const hit of this.hits) {
        const h = hit.hitsplats[0], key = h.damage * 2 + Number(h.accurate);
        const old = merged.get(key);
        merged.set(key, old ? new WeightedHit(old.probability + hit.probability, old.hitsplats) : hit);
      }
      return new HitDistribution([...merged.values()].filter(h => h.probability > 0));
    }`);
   return {contents,loader:'ts'};
  });
 }
};
