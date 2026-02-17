import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

export interface RowData {
  id: string;
  symbol: string;
  price: number;
  change: number;
  volume: number;
  lastUpdate: number;
}

export const generateInitialData = (count: number): RowData[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: `row-${i}`,
    symbol: `SYM-${i}`,
    price: Math.random() * 1000,
    change: (Math.random() - 0.5) * 10,
    volume: Math.floor(Math.random() * 10000),
    lastUpdate: Date.now(),
  }));
};

export const useLiveUpdates = (initialDataCount: number = 1000) => {
  const initialDataForCount = useMemo(() => generateInitialData(initialDataCount), [initialDataCount]);
  const [data, setData] = useState<RowData[]>(initialDataForCount);
  const [prevCount, setPrevCount] = useState(initialDataCount);

  // If initialDataCount changes, reset data during render phase
  if (initialDataCount !== prevCount) {
    setPrevCount(initialDataCount);
    setData(initialDataForCount);
  }

  const [isProcessing, setIsProcessing] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const updateBuffer = useRef<Partial<RowData>[]>([]);
  const animationFrameId = useRef<number | null>(null);

  // Initialize data and Worker
  useEffect(() => {
    // Initialize Worker
    workerRef.current = new Worker(new URL('../workers/tableWorker.ts', import.meta.url));
    
    workerRef.current.onmessage = (e) => {
      const { type, payload } = e.data;
      if (type === 'PROCESSED_DATA') {
        setData(payload);
        setIsProcessing(false);
        isProcessingRef.current = false;
      } else if (type === 'PROCESSED_DATA_WINDOW') {
        const { rows, start } = payload;
        setData(current => {
          const newData = [...current];
          rows.forEach((row: RowData, i: number) => {
            newData[start + i] = row;
          });
          return newData;
        });

        setIsProcessing(false);
        isProcessingRef.current = false;
      }

    };

    workerRef.current.postMessage({ type: 'SET_DATA', payload: initialDataForCount });
    workerRef.current.postMessage({ type: 'START_SIMULATION' });


    return () => {
      workerRef.current?.postMessage({ type: 'STOP_SIMULATION' });
      workerRef.current?.terminate();
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };

  }, [initialDataCount, initialDataForCount]);

  const isProcessingRef = useRef(false);

  const currentRangeRef = useRef<{ start: number; end: number } | undefined>(undefined);

  // Handle high-frequency updates
  const pushUpdate = useCallback((updates: Partial<RowData>[], range?: { start: number, end: number }) => {
    if (range) {
      currentRangeRef.current = range;
    }
    
    if (updates.length > 0) {
      updateBuffer.current.push(...updates);
    }
    
    
    if (!animationFrameId.current) {
      animationFrameId.current = requestAnimationFrame(() => {
        if (updateBuffer.current.length > 0) {
          workerRef.current?.postMessage({ 
            type: 'UPDATE_DATA', 
            payload: updateBuffer.current 
          });
          updateBuffer.current = [];
        }
        
        // Request processed data back ONLY if we're not already processing
        if (!isProcessingRef.current) {
          isProcessingRef.current = true;
          setIsProcessing(true);
          const currentRange = range || currentRangeRef.current;
          workerRef.current?.postMessage({ 
            type: 'PROCESS', 
            payload: { sortBy: null, sortDir: 'asc', filter: null, range: currentRange } 
          });
        }
        
        animationFrameId.current = null;
      });
    }
  }, []);

  // Poll for live updates
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (currentRangeRef.current) {
        pushUpdate([], currentRangeRef.current);
      }
    }, 1000); // Poll every 100ms

    return () => clearInterval(intervalId);
  }, [pushUpdate]);



  return { data, pushUpdate, isProcessing };
};
