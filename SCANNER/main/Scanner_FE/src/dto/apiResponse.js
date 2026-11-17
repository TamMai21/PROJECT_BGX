export const API_V2_MEDIA_TYPE = 'application/vnd.bgx.v2+json';

export const toApiResponse = (payload, status = 200) => {
  const body = payload && typeof payload === 'object' ? payload : { data: payload };
  const rawError = body.error || null;
  const ec = body.EC !== undefined ? Number(body.EC) : undefined;
  const hasValidData = Boolean(body.DT || body.data);
  const isBusinessError = Boolean(rawError) && !(rawError?.message && /thành công|successfully/i.test(rawError.message));
  const isEcSuccess = ec === undefined || ec === 1 || (ec === 0 && (hasValidData || /thành công|successfully/i.test(body.EM || body.message || '')));

  const error = isBusinessError ? rawError : (isEcSuccess ? null : (rawError || { code: 'BUSINESS_ERROR', message: body.EM || body.message || '' }));

  return {
    ...body,
    EC: body.EC !== undefined ? body.EC : (error ? -1 : 1),
    EM: body.EM || body.message || error?.message || '',
    DT: body.DT !== undefined ? body.DT : body.data,
    data: body.data ?? body.DT,
    message: body.message || body.EM || error?.message || '',
    error,
    ok: !error && status >= 200 && status < 400 && isEcSuccess,
    status,
  };
};
