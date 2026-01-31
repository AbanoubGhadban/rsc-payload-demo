import { buildServerRenderer } from 'react-on-rails-rsc/server.node';
import React from 'react';
import { App } from '../src/App';
import { Counter } from './ClientComponent';
import fs from 'fs';
import { PassThrough } from'stream';
import { finished } from 'stream/promises';

const manifestStr = fs.readFileSync('./public/react-client-manifest.json');
const manifest = JSON.parse(manifestStr);
const { renderToPipeableStream } = buildServerRenderer(manifest);

const serializeObject = async (name, obj) => {
  console.log(`*******Serializing Object "${name}"*******`);
  const stream1 = renderToPipeableStream(obj);
  const passThrough = new PassThrough();
  stream1.pipe(passThrough);
  passThrough.on('data', (chunk) => {
    console.log(chunk.toString());
  });
  await finished(passThrough);
  console.log(`*******Serialized Object "${name}"*******`);
}

async function createComplexAsyncObject(level = 0, delay = 1000) {
  if (level === 4){
    return;
  }

  await new Promise((resolve) => {
    setTimeout(() => {
      resolve();
    }, delay);
  });
  return {
    name: `Object at level ${level}`,
    asyncValue1: createComplexAsyncObject(level + 1),
    asyncValue2: createComplexAsyncObject(level + 1, 2000),
  }
}

async function main() {
  await serializeObject("Simple Object", {name: 'abnanoub'});
  await serializeObject("Simple Object", [{name: 'abnanoub'},{name: 'abnanoub'}]);
  await serializeObject("Simple Promise", new Promise((resolve) => {
    setTimeout(() => {
      resolve("Delayed Value");
    }, 1000);
  }));
  await serializeObject("Nested Promise", new Promise((resolve) => {
    setTimeout(() => {
      resolve(new Promise((resolve2) => {
        resolve2({ type: "nested object" });
      }));
    }, 1000);
  }));
  await serializeObject("Complext Async Object", createComplexAsyncObject());
  await serializeObject("Async React Element", React.createElement(App, null));

  await serializeObject("null", null);
  await serializeObject("number 42", 42);
  await serializeObject("boolean true", true);
  await serializeObject("just a plain string", 'hello world');
  await serializeObject("undefined", undefined);

  await serializeObject("special numbers", {
    inf: Infinity,
    negInf: -Infinity,
    notANumber: NaN,
    negativeZero: -0,
  });

  await serializeObject("a Date", new Date('2025-01-15T10:30:00Z'));

  await serializeObject("BigInt", BigInt('99999999999999999'));

  await serializeObject("global symbol", { s: Symbol.for('my.test.symbol') });
  // await serializeObject("local symbol", { s: Symbol('nope') }); // throws

  await serializeObject("a Map", new Map([['a', 1], ['b', 2]]));
  // gets its own chunk, referenced with $Q

  await serializeObject("a Set", new Set([10, 20, 30, 'hello']));

  await serializeObject("Uint8Array", new Uint8Array([72, 101, 108, 108, 111]));
  await serializeObject("Float64Array", new Float64Array([3.14, 2.718]));

  await serializeObject("dollar string", '$100 dollars');
  await serializeObject("dollar string in object", { price: '$50' });

  await serializeObject("Client Component (Counter)", React.createElement(Counter));

  await serializeObject("Client ref as prop", { myComponent: Counter });

  await serializeObject("Promise -> element", new Promise((resolve) => {
    setTimeout(() => {
      resolve(React.createElement('p', null, 'arrived from promise'));
    }, 500);
  }));

  const jsObjectWithDifferentPrimitives = {
    null: null,
    undefined: undefined,
    number: 42,
    boolean: true,
    string: 'hello world',
    specialNumbers: {
      inf: Infinity,
      negInf: -Infinity,
      notANumber: NaN,
      negativeZero: -0,
    },
    date: new Date('2025-01-15T10:30:00Z'),
    globalSymbol: Symbol.for('my.test.symbol'),
    map: new Map([['a', 1], ['b', 2]]),
    set: new Set([10, 20, 30, 'hello']),
    Uint8Array: new Uint8Array([72, 101, 108, 108, 111]),
    Float64Array: new Float64Array([3.14, 2.718]),
    dollarString: '$100 dollars',
  };

  await serializeObject("JS object with different javascript primitives and objects", jsObjectWithDifferentPrimitives);

  console.log(JSON.stringify(jsObjectWithDifferentPrimitives, null, 2));
}

main();
