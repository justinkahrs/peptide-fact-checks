export const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body, null, 2), {
    ...init,
    headers: {
      "content-type": "application/json",
      ...init.headers,
    },
  });

export const readJson = async <T>(request: Request): Promise<T> => {
  const text = await request.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
};

