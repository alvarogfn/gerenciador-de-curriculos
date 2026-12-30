import 'virtual:uno.css';
import { afterEach } from 'vitest';
import { db } from '@/db/database';

afterEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()));
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = 'lng=; Path=/; Max-Age=0; SameSite=Lax';
});
