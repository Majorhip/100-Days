// Makes the new animals: assets/wildlife/*.glb.   node tools/wildlife/make.mjs [names]
// Then look at them: node tools/wildlife/look.mjs <folder for the pictures> [names]
for (const f of ['land', 'birds', 'sea', 'pools']) await import(`./${f}.mjs`);
