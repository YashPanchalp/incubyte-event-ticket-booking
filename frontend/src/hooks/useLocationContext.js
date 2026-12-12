import { useContext } from "react";
import LocationContext from "../context/locationContextObject.js";

function useLocationContext() {
  const context = useContext(LocationContext);

  if (!context) {
    throw new Error(
      "useLocationContext must be used inside a LocationProvider"
    );
  }

  return context;
}

export default useLocationContext;
