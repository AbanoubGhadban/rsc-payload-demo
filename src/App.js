import React, { Suspense } from "react";
import { Counter } from './ClientComponent';

const PromiseContainer = async ({ id, promise }) => {
  const value = await promise;
  return <>
    <p>Value of component {id} is: "{value}"</p>
    <Counter />
  </>
};

const delay = (ms, value) => new Promise((resolve) => {
  setTimeout(() => {
    resolve(value);
  }, ms);
});

function InnerApp() {
  const promise1 = delay(500, 'value 1');
  const promise2= delay(1000, 'value 2');
  return (
    <div>
      <h1 style={{ fontWeight: 'bold' }}>App Header</h1>
      <Suspense fallback={<p>Loading Component 1</p>}>
        <PromiseContainer id="1" promise={promise1} />
      </Suspense>
      <Suspense fallback={<p>Loading Component 2</p>}>
        <PromiseContainer id="2" promise={promise2} />
      </Suspense>
    </div>
  )
}

export function App() {
  return (
    <div>
      <Counter />
      <InnerApp />
      <InnerApp />
    </div>
  );
}
