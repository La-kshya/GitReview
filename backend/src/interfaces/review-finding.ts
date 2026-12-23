import type { FindingCategory, FindingSeverity } from '../types/domain.js';

export interface ReviewFinding {
    category: FindingCategory;
    severity: FindingSeverity;
    title: string;
    description: string;
    file?: string;
    line?: number;
}
