import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import type { paths } from '../types/api.generated'
import { api } from './client'

type ApiPath = keyof paths & string
type ApiMethod = 'get' | 'post' | 'put' | 'patch' | 'delete'

type ApiMethods<Path extends ApiPath> = {
  [Method in ApiMethod]: Method extends keyof paths[Path]
    ? [NonNullable<paths[Path][Method]>] extends [never]
      ? never
      : Method
    : never
}[ApiMethod]

type Operation<Path extends ApiPath, Method extends ApiMethod> = Method extends keyof paths[Path]
  ? NonNullable<paths[Path][Method]>
  : never

type OperationPathParameters<OperationType> = OperationType extends { parameters: infer Parameters }
  ? Parameters extends { path: infer PathParameters }
    ? PathParameters
    : never
  : never

type OperationQueryParameters<OperationType> = OperationType extends { parameters: infer Parameters }
  ? Parameters extends { query?: infer QueryParameters }
    ? QueryParameters
    : never
  : never

type OperationRequestData<OperationType> = OperationType extends {
  requestBody?: infer RequestBody
}
  ? NonNullable<RequestBody> extends { content: infer Content }
    ? Content extends object
      ? Content[keyof Content]
        | ('multipart/form-data' extends keyof Content ? FormData : never)
      : never
    : never
  : never

type RequestDataConfiguration<OperationType> = [OperationRequestData<OperationType>] extends [never]
  ? { data?: never }
  : OperationType extends { requestBody: unknown }
    ? { data: OperationRequestData<OperationType> }
    : { data?: OperationRequestData<OperationType> }

type RequestPathConfiguration<OperationType> = [OperationPathParameters<OperationType>] extends [never]
  ? { pathParams?: never }
  : { pathParams: OperationPathParameters<OperationType> }

type RequestQueryConfiguration<OperationType> = [OperationQueryParameters<OperationType>] extends [never]
  ? { params?: never }
  : { params?: OperationQueryParameters<OperationType> }

type SuccessResponses<Responses> = {
  [Status in keyof Responses]: `${Extract<Status, string | number>}` extends `2${string}`
    ? Responses[Status]
    : never
}[keyof Responses]

type ResponseData<OperationType> = OperationType extends { responses: infer Responses }
  ? SuccessResponses<Responses> extends infer Response
    ? Response extends { content: infer Content }
      ? Content[keyof Content]
      : void
    : never
  : unknown

type ApiRequestOptions<Path extends ApiPath, Method extends ApiMethods<Path>> = Omit<
  AxiosRequestConfig,
  'url' | 'method' | 'params' | 'data'
> & {
  path: Path
  method: Method
} & RequestPathConfiguration<Operation<Path, Method>>
  & RequestQueryConfiguration<Operation<Path, Method>>
  & RequestDataConfiguration<Operation<Path, Method>>

export type ApiQueryParameters<Path extends ApiPath, Method extends ApiMethods<Path>> =
  OperationQueryParameters<Operation<Path, Method>>

type RuntimeRequestOptions = Omit<AxiosRequestConfig, 'url'> & {
  path: string
  pathParams?: Record<string, string | number>
}

function resolveApiPath(path: string, parameters?: Record<string, string | number>) {
  const resolvedPath = path.replace(/\{([^}]+)\}/g, (_match, name: string) => {
    const value = parameters?.[name]
    if (value === undefined) throw new Error(`Missing API path parameter: ${name}`)
    return encodeURIComponent(String(value))
  })

  return resolvedPath.replace(/^\/api(?=\/|$)/, '')
}

export function apiRequest<Path extends ApiPath, Method extends ApiMethods<Path>>(
  request: ApiRequestOptions<Path, Method> & { responseType: 'blob' },
): Promise<AxiosResponse<Blob>>
export function apiRequest<Path extends ApiPath, Method extends ApiMethods<Path>>(
  request: ApiRequestOptions<Path, Method>,
): Promise<AxiosResponse<ResponseData<Operation<Path, Method>>>>
export function apiRequest(request: RuntimeRequestOptions): Promise<AxiosResponse<unknown>> {
  const { path, pathParams, ...config } = request
  return api.request({ ...config, url: resolveApiPath(path, pathParams) })
}

export type RequestOptions = {
  signal?: AbortSignal
}

export type PageRequestOptions = RequestOptions & {
  page?: number
  pageSize?: number
}

type PageQuery = {
  page?: number
  page_size?: number
}

export function requestConfig(options: PageRequestOptions = {}): {
  signal?: AbortSignal
  params?: PageQuery
} {
  const params = {
    ...(options.page === undefined ? {} : { page: options.page }),
    ...(options.pageSize === undefined ? {} : { page_size: options.pageSize }),
  }
  return {
    ...(Object.keys(params).length ? { params } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  }
}
