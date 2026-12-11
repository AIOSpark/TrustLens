export type { RiskSignal, RiskResult } from "./types.js";
export type { RiskClassification, Confidence } from "@trustlens/shared-types";
export { evaluate } from "./evaluate.js";
export { defaultConfig } from "./config.js";
export { createSignal, SIGNAL_SOURCES, SIGNAL_EXPLANATIONS, type SignalType } from "./signals.js";
