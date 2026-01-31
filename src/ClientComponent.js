"use client";

import React, { useState } from 'react';

export function Counter() {
  const [counter, setCounter] = useState(0);

  return (
    <div>
      <label>{counter}</label>
      <button onClick={setCounter((v) => v+1)}>Increment</button>
    </div>
  )
}
