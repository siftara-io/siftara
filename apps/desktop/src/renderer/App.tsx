import { PRODUCT_NAME } from "@siftara/core";
import { ConnectionView } from "./ConnectionView.tsx";
import { useConnection } from "./use-connection.ts";

export function App() {
  const connection = useConnection();
  return (
    <main>
      <h1>{PRODUCT_NAME}</h1>
      {connection && (
        <ConnectionView
          connection={connection}
          onConnect={() => void window.siftara.connect()}
        />
      )}
    </main>
  );
}
