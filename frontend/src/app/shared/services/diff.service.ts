import { Injectable } from '@angular/core';
import type { Review } from '../interfaces/models';

@Injectable({ providedIn: 'root' })
export class DiffService {
    annotatedDiff(review: Review, diff = review.diff) {
        let file = '';
        let line = 0;
        return diff?.split(/\r?\n/).map(text => {
            const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(text);
            if (text.startsWith('diff --git ')) {
                file = '';
                line = 0;
            } else if (!line && text.startsWith('+++ b/')) {
                file = text.slice(6).trimEnd();
            } else if (hunk) {
                line = Number(hunk[1]);
            }
            const number = line && /^[+ ]/.test(text) ? line++ : undefined;
            return {
                text, number,
                style: hunk ? 'hunk' : !line ? '' : text.startsWith('+') ? 'plus' : text.startsWith('-') ? 'minus' : '',
                notes: number && file ? review.findings.filter(note => note.file === file && note.line === number) : []
            };
        });
    }

    fileDiffs(review: Review) {
        if (!review.diff) return [];
        return review.diff.split(/\r?\n(?=diff --git )/).map(diff => {
            const header = diff.split(/^@@ /m, 1)[0];
            const path = /^\+\+\+ b\/(.+)$/m.exec(header)?.[1]
                ?? /^(?:rename|copy) to (.+)$/m.exec(header)?.[1]
                ?? /^--- a\/(.+)$/m.exec(header)?.[1]
                ?? /^diff --git .+ "?b\/(.+?)"?$/m.exec(header)?.[1]
                ?? 'File changes';
            return { path: path.trimEnd(), lines: this.annotatedDiff(review, diff) };
        });
    }
}
