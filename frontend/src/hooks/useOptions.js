import { useEffect, useState } from 'react';

const useOptions = (fetchList, toOption, params = {}) => {
  const [options, setOptions] = useState([]);
  const [items, setItems] = useState([]);
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    let active = true;
    fetchList({ limit: 100, ...params })
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setOptions(result.items.map(toOption));
      })
      .catch(() => active && setOptions([]));
    return () => {
      active = false;
    };
  }, [paramsKey]);

  return { options, items };
};

export default useOptions;
