import { getPool } from "@/lib/db";
import { ReportHaircutAgunanData, HaircutAgunanItem } from "@/lib/laporan-parameter-haircut-agunan/types/haircutAgunan";

export async function getLaporanHaircutAgunanFromDB(
  segmen: string = "ALL",
  agunan: string = "ALL"
): Promise<ReportHaircutAgunanData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT Bank Syariah XYZ";

  // 1. Fetch Lists for dropdowns
  const qSegmen = await pool.query(`select name from segment where kodeform = 'LGD' and id != 99 order by id asc`);
  const segmenList = qSegmen.rows.map((r: any) => r.name);

  const qAgunan = await pool.query(`select keterangan from ref_agunan order by keterangan asc`);
  const agunanList = qAgunan.rows.map((r: any) => r.keterangan);

  const params: any[] = [];
  const conditions: string[] = [];
  let filterSegmen = segmen;
  if (segmen !== "ALL") {
    if (filterSegmen.includes("-")) {
      filterSegmen = filterSegmen.substring(filterSegmen.indexOf("-") + 1).trim();
    }
    params.push(filterSegmen);
    conditions.push(`segmen = $${params.length}`);
  }
  if (agunan !== "ALL") {
    params.push(agunan);
    conditions.push(`jenis_agunan = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";

  const query = `
    select
      segmen,
      jenis_agunan,
      fsv_disc,
      penalty,
      liq_cost,
      coalesce(time_to_sale::varchar, '0') || ' Bulan' as time_to_sale,
      status_otorisasi
    from (
      select
        ltrim(substring(a.name, strpos(a.name, '-') + 1, length(a.name))) as segmen,
        b.keterangan as jenis_agunan,
        coalesce(b.haircut, 0) * 100 as fsv_disc,
        case when d.jenis_agunan is not null then coalesce(c.persentase, 0) * 100 else 0 end as penalty,
        coalesce(b.cost, 0) * 100 as liq_cost,
        round(avg(c.bulan_max) over (partition by b.keterangan))::int as time_to_sale,
        coalesce(e.status_otorisasi, 'APPROVED BY SYSTEM') as status_otorisasi
      from segment a
      left join ref_agunan b on true
      left join param_vintage_penalty c on b.tipeagunan = c.jenis_agunan and c.bulan_max != 999
      left join (
        select jenis_agunan
        from agunan
        where jenis_akad = '080'
        group by jenis_agunan
      ) d on b.tipeagunan = d.jenis_agunan
      left join (
        select a.kunci, concat('APPROVED BY ', a.username) as status_otorisasi
        from tblaudittrails a
        inner join (
          select max(tgldilakukan) as tgldilakukan, kunci
          from tblaudittrails
          where noform like '%FRM-REF_AGUNAN%'
          group by kunci
        ) b on a.tgldilakukan = b.tgldilakukan and a.kunci = b.kunci
      ) e on b.tipeagunan = e.kunci
      where a.kodeform = 'LGD' and a.id != 99
    ) aa
    ${whereClause}
    group by
      segmen,
      jenis_agunan,
      fsv_disc,
      penalty,
      liq_cost,
      time_to_sale,
      status_otorisasi
    order by segmen, jenis_agunan asc
  `;

  let data: HaircutAgunanItem[] = [];
  try {
    const q = await pool.query(query, params);

    data = q.rows.map((row: any) => ({
      segmen: row.segmen || "",
      jenisAgunan: row.jenis_agunan || "",
      fsvDisc: Number(row.fsv_disc) || 0,
      penalty: Number(row.penalty) || 0,
      liqCost: Number(row.liq_cost) || 0,
      timeToSale: row.time_to_sale || "0 Bulan",
      statusOtorisasi: row.status_otorisasi || "",
    }));
  } catch (e) {
    console.error("Failed to fetch haircut agunan data:", e);
  }

  return {
    meta: {
      bankName: bankName,
      reportTitle: "REPORT AUDIT : RINGKASAN PARAMETER HAIRCUT AGUNAN",
      segmenList,
      agunanList,
    },
    data,
  };
}


export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `
      select * from ref_dashboard_theme where is_active = true
    `;
    const result = await pool.query(query);
    if (result.rows && result.rows.length > 0) {
      return result.rows[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}
