import { DiffService } from '../../shared/services/diff.service';

it('matches notes by new line and file across deletions and hunk boundaries', () => {
    const lines = new DiffService().annotatedDiff({
        id: 'review', score: 85, merge_ready: false, risk_level: 'MEDIUM', summary: 'Test',
        suggestions: [], test_recommendations: [],
        findings: [{
            category: 'TESTING', severity: 'LOW', title: 'Add tests', description: 'Cover this change',
            file: 'two.ts', line: 20
        }],
        diff: [
            'diff --git a/one.ts b/one.ts', '+++ b/one.ts', '@@ -20 +20 @@', '+other',
            'diff --git a/two.ts b/two.ts', '+++ b/two.ts', '@@ -1 +1 @@', ' context',
            '@@ -19,2 +19,2 @@', ' unchanged', '-old', '+new'
        ].join('\n')
    });
    expect(lines?.filter(line => line.notes.length).map(line => line.text)).toEqual(['+new']);
});
