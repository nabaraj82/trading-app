/* eslint-disable @typescript-eslint/no-explicit-any */

// This worker handles sorting and filtering for the massive table
// to prevent the main thread from lagging during high-frequency updates.

let data: any[] = [];
const indexMap = new Map<string, number>();
let simulationInterval: any = null;

function startSimulation() {
  if (simulationInterval) return;
  simulationInterval = setInterval(() => {
    // Update a HUGE batch internally (no IPC cost!)
    for (let i = 0; i < 5000; i++) {
      const randomIndex = Math.floor(Math.random() * data.length);
      const row = data[randomIndex];
      if (row) {
        row.price += (Math.random() - 0.5) * 5;
        row.change = (Math.random() - 0.5) * 2;
        row.lastUpdate = Date.now();
      }
    }
    // We don't postMessage here; the main thread will 'pull' data when ready
  }, 16); // Run at ~60fps
}


self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;

  switch (type) {
    case 'SET_DATA':
      data = payload;
      indexMap.clear();
      data.forEach((row, index) => {
        indexMap.set(row.id, index);
      });
      self.postMessage({ type: 'DATA_READY', payload: data.length });
      break;

    case 'START_SIMULATION':
      startSimulation();
      break;

    case 'STOP_SIMULATION':
      if (simulationInterval) {
        clearInterval(simulationInterval);
        simulationInterval = null;
      }
      break;


    case 'UPDATE_DATA':
      // Efficiently update specific rows using the index map
      payload.forEach((update: any) => {
        const index = indexMap.get(update.id);
        if (index !== undefined) {
          data[index] = { ...data[index], ...update };
        }
      });
      break;


    case 'PROCESS':
      const { sortBy, sortDir, filter, range } = payload;
      let processed = [...data];

      if (filter) {
        processed = processed.filter(row => 
          Object.values(row).some(val => 
            String(val).toLowerCase().includes(filter.toLowerCase())
          )
        );
      }

      if (sortBy) {
        processed.sort((a, b) => {
          const valA = a[sortBy];
          const valB = b[sortBy];
          if (valA < valB) return sortDir === 'asc' ? -1 : 1;
          if (valA > valB) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }

      // WINDOWING: If a range is provided, only send that slice
      // This is the CRITICAL optimization for 100k rows
      if (range) {
        const { start, end } = range;
        const totalCount = processed.length;
        const slice = processed.slice(start, end);
        self.postMessage({ 
          type: 'PROCESSED_DATA_WINDOW', 
          payload: { 
            rows: slice, 
            totalCount,
            start 
          } 
        });
      } else {
        self.postMessage({ type: 'PROCESSED_DATA', payload: processed });
      }
      break;

  }
};
