import callApi from './api'

export interface ReasonCodeRequest {
  company?: string
  filter?: string
  userID?: string
}

export const depwn2021Service = {
  // เรียก API ผ่าน Next.js API route
  getReasonCodeByQuery: async (params: ReasonCodeRequest = {}) => {
    let result = await fetch('/b-api/depwn2021/get-reason-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      } as Record<string, string>,
      body: JSON.stringify({
        company: params.company || 'PTG',
        filter: params.filter || '',
        userID: params.userID || 'sereephapd',
        ...params
      })
    })
    return result.json()
  },
  GetPart: async (body: any = {}) => {
    let result = await fetch('/b-api/depwn2021/get-part', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      } as Record<string, string>,
      body: JSON.stringify(body)
    })
    return result.json()
  },
  GetWarehouse: async (body: any = {}) => {
    let result = await fetch('/b-api/depwn2021/get-warehouse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      } as Record<string, string>,
      body: JSON.stringify({
        company: body.company || 'PTG',
        filter: body.filter || '',
        userID: body.userID || 'sereephapd'
      })
    })
    return result.json()
  },
  GetWarehouseBin: async (body: any = {}) => {
    let result = await fetch('/b-api/depwn2021/get-warehouse-bin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      } as Record<string, string>,
      body: JSON.stringify({
        company: body.company || 'PTG',
        warehouseCode: body.warehouseCode || '',
        filter: body.filter || '',
        userID: body.userID || 'sereephapd'
      })
    })
    return result.json()
  }
}