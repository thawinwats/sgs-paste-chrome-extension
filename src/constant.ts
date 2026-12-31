export const FEATURES = {
  transcript: {
    name: "บันทึกผลการเรียน",
  },
  coreValues: {
    name: "บันทึก คุณลักษณะอันพึงประสงค์",
  },
  literacy: {
    name: "บันทึก การอ่าน คิดวิเคราะห์ และเขียน",
  },
} as const;

export type FeatureKey = keyof typeof FEATURES;
