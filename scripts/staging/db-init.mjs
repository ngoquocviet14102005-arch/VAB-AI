// Staging: create database vab_staging (if missing) and the vector extension.
import postgres from "postgres";
const base = process.argv[2];
if (!base) throw new Error("usage: node db-init.mjs <postgres-url-without-db-name>");
const admin = postgres(`${base}/postgres`, { max: 1 });
try {
  const r = await admin`select 1 from pg_database where datname = 'vab_staging'`;
  if (!r.length) await admin.unsafe("CREATE DATABASE vab_staging");
} finally { await admin.end(); }
const db = postgres(`${base}/vab_staging`, { max: 1 });
try { await db.unsafe("CREATE EXTENSION IF NOT EXISTS vector"); console.log("vab_staging ready"); } finally { await db.end(); }
