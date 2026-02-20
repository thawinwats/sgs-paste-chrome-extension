import type { FEATURES } from "../constant";

type Features = typeof FEATURES;

export function findCurrent(features: Features): keyof Features | null { 
  const containerId = "ctl00_PageContent_UpdatePanel1";
  const container = document.getElementById(containerId);

  if (!container) return null;

  // Find the entry [key, value] where the condition is met
  const foundEntry = Object.entries(features).find(([_, feature]) => {
    const xpath = `.//td[contains(., '${feature.name}')]`;
    const result = document.evaluate(
      xpath, 
      container, 
      null, 
      XPathResult.FIRST_ORDERED_NODE_TYPE, 
      null
    );

    return !!result.singleNodeValue; // Returns true if element exists
  });

  // Return only the key (index 0) if found, otherwise null
  return foundEntry ? (foundEntry[0] as keyof Features) : null;
}