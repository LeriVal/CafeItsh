import ExcelJS from 'exceljs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
const sufijo = Date.now()
let adminToken = ''
let clienteToken = ''

beforeAll(async () => {
  env = await levantar()
  adminToken = (await env.usuario(`xlsx-admin-${sufijo}@itsh.edu.mx`, 'administrador')).token
  clienteToken = (await env.usuario(`xlsx-cliente-${sufijo}@itsh.edu.mx`, 'usuario')).token
})

afterAll(async () => {
  await env.cerrar()
})

function pedir(token: string) {
  return fetch(`${env.base}/api/reportes/dia.xlsx?fecha=2030-07-15`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

describe('reporte del día en Excel (FR-031)', () => {
  it('entrega un libro legible con el encabezado de la cafetería', async () => {
    const res = await pedir(adminToken)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-disposition')).toContain('reporte-2030-07-15.xlsx')
    const libro = new ExcelJS.Workbook()
    await libro.xlsx.load(await res.arrayBuffer())
    const hoja = libro.getWorksheet('Reporte del día')
    expect(String(hoja?.getCell('A1').value)).toContain('CAFETERÍA ITSH')
    expect(hoja?.getCell('A4').value).toBe('Resumen de ventas')
  })

  it('no permite descargarlo a un cliente', async () => {
    expect((await pedir(clienteToken)).status).toBe(403)
  })
})

describe('reporte del día en PDF (FR-031)', () => {
  const pedirPdf = (token: string) =>
    fetch(`${env.base}/api/reportes/dia.pdf?fecha=2030-07-15`, {
      headers: { Authorization: `Bearer ${token}` },
    })

  it('lo entrega como archivo adjunto', async () => {
    const res = await pedirPdf(adminToken)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/pdf')
    expect(res.headers.get('content-disposition')).toContain('attachment; filename="reporte-2030-07-15.pdf"')
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-')
  })

  it('no lo entrega a un cliente', async () => {
    expect((await pedirPdf(clienteToken)).status).toBe(403)
  })
})
