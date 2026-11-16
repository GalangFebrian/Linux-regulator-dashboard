import { Pool } from "pg";

const pool = new Pool({
  host: "192.168.12.95",
  port: 5432,
  user: "postgres",
  password: "admin123",
  database: "iPSAK413",
});

export async function getPool(): Promise<any> {
  const wrapRows = (res: any) => {
    if (res && res.rows) {
      res.rows = res.rows.map((row: any) => new Proxy(row, {
        get: (target, prop, receiver) => {
          if (typeof prop === 'string') {
            const lowerProp = prop.toLowerCase();
            for (const key in target) {
              if (key.toLowerCase() === lowerProp) {
                return target[key];
              }
            }
          }
          return Reflect.get(target, prop, receiver);
        }
      }));
    }
    return res;
  };

  const customPool = Object.assign(pool, {
    query: async function (...args: any[]) {
      // @ts-ignore
      const res = await pool.constructor.prototype.query.apply(pool, args);
      return wrapRows(res);
    },
    request: function () {
      const inputs: { name: string, value: any }[] = [];
      const req = {
        input: function (name: string, typeOrValue: any, value?: any) {
          if (value !== undefined) {
            inputs.push({ name, value });
          } else {
            inputs.push({ name, value: typeOrValue });
          }
          return this;
        },
        query: async function (q: string) {
          let pgQuery = q;
          const pgParams: any[] = [];
          inputs.forEach((input, index) => {
            const regex = new RegExp(`@${input.name}\\b`, 'gi');
            pgQuery = pgQuery.replace(regex, `$${index + 1}`);
            pgParams.push(input.value);
          });
          // @ts-ignore
          const res = await pool.constructor.prototype.query.apply(pool, [pgQuery, pgParams]);
          return wrapRows(res);
        }
      };
      return req;
    }
  });
  return customPool;
}


