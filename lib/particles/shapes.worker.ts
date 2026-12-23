import { buildShape } from "./shapes";

/** Works out the shapes off the main thread, one after another, in the order asked for. */
self.onmessage = ({ data }: MessageEvent<{ names: string[]; count: number }>) => {
  for (const name of data.names) {
    const shape = buildShape(name, data.count);
    (self as unknown as Worker).postMessage({ name, ...shape }, [shape.seats.buffer, shape.tints.buffer]);
  }
};
