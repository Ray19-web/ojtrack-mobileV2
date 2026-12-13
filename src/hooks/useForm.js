import { useState } from 'react';

export function useForm(init) {
  const [v, setV] = useState(init);
  const [e, setE] = useState({});
  const set = (k) => (x) => { setV((p) => ({ ...p, [k]: x })); setE((p) => ({ ...p, [k]: undefined })); };
  return { v, setV, e, setE, set };
}
