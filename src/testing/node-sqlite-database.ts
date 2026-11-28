/// <reference types="node" />

import { DatabaseSync } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

type SQLiteValue = string | number | null;

class NodeSQLiteDatabase {
  private readonly connection = new DatabaseSync(':memory:');
  private transactionQueue: Promise<void> = Promise.resolve();

  constructor() {
    this.connection.exec('PRAGMA foreign_keys = ON;');
  }

  async execAsync(sql: string): Promise<void> {
    this.connection.exec(sql);
  }

  async runAsync(sql: string, ...parameters: SQLiteValue[]) {
    const result = this.connection.prepare(sql).run(...parameters);
    return {
      changes: Number(result.changes),
      lastInsertRowId: Number(result.lastInsertRowid),
    };
  }

  async getAllAsync<T>(sql: string, ...parameters: SQLiteValue[]): Promise<T[]> {
    return this.connection.prepare(sql).all(...parameters) as T[];
  }

  async getFirstAsync<T>(sql: string, ...parameters: SQLiteValue[]): Promise<T | null> {
    return (this.connection.prepare(sql).get(...parameters) as T | undefined) ?? null;
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    this.connection.exec('BEGIN;');
    try {
      await task();
      this.connection.exec('COMMIT;');
    } catch (error) {
      this.connection.exec('ROLLBACK;');
      throw error;
    }
  }

  withExclusiveTransactionAsync(
    task: (transaction: SQLiteDatabase) => Promise<void>,
  ): Promise<void> {
    const operation = this.transactionQueue.then(async () => {
      this.connection.exec('BEGIN IMMEDIATE;');
      try {
        await task(this.asSQLiteDatabase());
        this.connection.exec('COMMIT;');
      } catch (error) {
        this.connection.exec('ROLLBACK;');
        throw error;
      }
    });
    this.transactionQueue = operation.catch(() => undefined);
    return operation;
  }

  asSQLiteDatabase(): SQLiteDatabase {
    return this as unknown as SQLiteDatabase;
  }

  close(): void {
    this.connection.close();
  }
}

export function createNodeSQLiteDatabase(): {
  database: SQLiteDatabase;
  close: () => void;
} {
  const adapter = new NodeSQLiteDatabase();
  return {
    database: adapter.asSQLiteDatabase(),
    close: () => adapter.close(),
  };
}
