export const API_V2_MEDIA_TYPE = 'application/vnd.bgx.v2+json';

export const toApiResponse = (payload, status = 200) => {
  const body = payload && typeof payload === 'object' ? payload : { data: payload };
  const error = body.error || null;
  return {
    data: body.data,
    message: body.message || error?.message || '',
    error,
    ok: !error && status >= 200 && status < 400,
    status,
  };
};
