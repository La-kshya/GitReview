import type { QueryResult, QueryResultRow } from 'pg';

export interface Database {
    query<T extends QueryResultRow = QueryResultRow>(
        text: string,
        values?: readonly unknown[]
    ): Promise<QueryResult<T>>;
}
