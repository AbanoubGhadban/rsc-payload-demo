const { buildClientRenderer } = require('react-on-rails-rsc/client.node');
const { PassThrough } = require('stream');

const { createFromNodeStream } = buildClientRenderer({
  filePathToModuleMetadata: {},
  moduleLoading: {},
}, {
  filePathToModuleMetadata: {},
  moduleLoading: {},
});

// push raw flight chunks into a stream and see what the client reconstructs
const deserialize = async (name, chunks, opts = {}) => {
  console.log(`\n*******Deserializing "${name}"*******`);
  console.log('Raw chunks:');
  chunks.forEach(c => console.log('  ' + c.trimEnd()));

  const stream = new PassThrough();

  if (opts.delays) {
    let i = 0;
    for (const c of chunks) {
      const delay = opts.delays[i] || 0;
      if (delay > 0) {
        console.log(`  ... waiting ${delay}ms before next chunk ...`);
        await new Promise(r => setTimeout(r, delay));
      }
      stream.push(c);
      i++;
    }
    stream.push(null);
  } else {
    chunks.forEach(c => stream.push(c));
    stream.push(null);
  }

  try {
    const result = await createFromNodeStream(stream);
    console.log('Result:', result);
    console.log('Type:', typeof result);
    if (result && typeof result === 'object') {
      console.log('Keys:', Object.keys(result));
    }
  } catch(e) {
    console.log('Caught error:', e.message || e);
  }
  console.log(`*******Deserialized "${name}"*******`);
};

async function main() {
  // simplest possible payloads
  await deserialize('plain string', [
    '0:"hello world"\n',
  ]);
  await deserialize('plain string', [
    '0:["$1","$1"]\n',
    '1:{"name":"abanoub","role":"developer"}\n',
  ]);

  await deserialize('number', [
    '0:42\n',
  ]);

  await deserialize('null', [
    '0:null\n',
  ]);

  await deserialize('true', [
    '0:true\n',
  ]);

  await deserialize('simple object', [
    '0:{"name":"abanoub","role":"developer"}\n',
  ]);

  await deserialize('nested object', [
    '0:{"user":{"name":"abanoub","scores":[10,20,30]}}\n',
  ]);

  // $ prefix encoding
  await deserialize('object with undefined', [
    '0:{"present":"yes","missing":"$undefined"}\n',
  ]);

  await deserialize('special numbers', [
    '0:{"inf":"$Infinity","negInf":"$-Infinity","nan":"$NaN","negZero":"$-0"}\n',
  ]);

  await deserialize('Date value', [
    '0:{"created":"$D2025-01-15T10:30:00.000Z"}\n',
  ]);

  await deserialize('BigInt value', [
    '0:{"big":"$n99999999999999999"}\n',
  ]);

  await deserialize('Symbol value', [
    '0:{"sym":"$Sreact.element"}\n',
  ]);

  // "$$" on the wire becomes "$" in the result
  await deserialize('escaped dollar string', [
    '0:{"price":"$$100"}\n',
  ]);

  // $<hex> = reference to another chunk
  await deserialize('cross-chunk reference', [
    '1:{"name":"shared object"}\n',
    '0:{"first":"$1","second":"$1"}\n',
  ]);

  // $@<hex> = promise that resolves when the chunk arrives
  await deserialize('promise reference', [
    '0:"$@1"\n',
    '1:{"name":"Object at level 0","asyncValue1":"$@2","asyncValue2":"$@3"}\n',
    '2:{"name":"Object at level 1 (fast)"}\n',
    '3:{"name":"Object at level 1 (slow)"}\n',
  ]);

  // react elements: ["$", type, key, props]
  // "$" alone = REACT_ELEMENT_TYPE
  await deserialize('react element <div>hello</div>', [
    '0:["$","div",null,{"children":"hello"}]\n',
  ]);

  await deserialize('nested elements', [
    '0:["$","div",null,{"className":"app","children":[["$","h1",null,{"children":"Title"}],["$","p",null,{"children":"Body text"}]]}]\n',
  ]);

  await deserialize('keyed element', [
    '0:["$","li","item-1",{"children":"First item"}]\n',
  ]);

  // $L<hex> = lazy ref, used for client component element types
  // needs real webpack manifest to fully resolve so leaving it commented
  // await deserialize('import + lazy ref', [
  //   '1:I{"id":"./Counter","chunks":["chunk-abc"],"name":"Counter"}\n',
  //   '0:["$","$L1",null,{"label":"click me"}]\n',
  // ]);

  // E tag = error
  await deserialize('error chunk', [
    '0:E{"digest":"NOT_FOUND","message":"page not found", "stack": []}\n',
  ]).catch(e => console.log('Top-level catch:', e));

  // streaming: push chunks with delays between them
  console.log('\n--- streaming tests ---');
  await deserialize('delayed promise resolution', [
    '0:"$@1"\n',
    '1:"resolved after 2s"\n',
  ], {
    delays: [0, 2000], // second chunk arrives 2s later
  });

  await deserialize('staggered streaming', [
    '0:{"fast":"$@1","slow":"$@2"}\n',
    '1:"fast value"\n',
    '2:"slow value"\n',
  ], {
    delays: [0, 500, 2000],
  });
  // .fast and .slow are promises that resolve at different times

  // H tag = hint row, no chunk id, just side effect
  await deserialize('with hint row', [
    ':HD["https://cdn.example.com/style.css","style"]\n',
    '0:{"page":"home"}\n',
  ]);
  // H tag = hint row, no chunk id, just side effect
  await deserialize('with hint row', [
    '1:o5,Hello0:"$1"\n',
  ]);
}

main().then(() => {
  console.log('\ndone');
}).catch(e => {
  console.error('fatal:', e);
});
