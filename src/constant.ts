export const FEATURES = {
  transcript: {
    id: "ctl00_PageContent_TblTranscriptsTableControlCollapsibleRegion",
    name: "บันทึกผลการเรียน",
  },
  coreValues: {
    id: "ctl00_PageContent_TblTranscriptsQTableControlCollapsibleRegion",
    name: "บันทึก คุณลักษณะอันพึงประสงค์",
  },
  literacy: {
    id: "ctl00_PageContent_TblTranscriptsLTableControlCollapsibleRegion",
    name: "บันทึก การอ่าน คิดวิเคราะห์ และเขียน",
  },
} as const;

export type FeatureKey = keyof typeof FEATURES;
export type FeatureId = (typeof FEATURES)[FeatureKey]["id"];

/** JSON-serializable feature ids for passing into injected scripts (executeScript only receives args, not FEATURES). */
export function getFeatureIds(): Record<FeatureKey, string> {
  return {
    transcript: FEATURES.transcript.id,
    coreValues: FEATURES.coreValues.id,
    literacy: FEATURES.literacy.id,
  };
}