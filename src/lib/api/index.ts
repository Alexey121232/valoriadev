import OpenAPIClientAxios, { OpenAPIV3 } from "openapi-client-axios";
import { Client } from "../../openapi";
import definition from "./openapi.json";

const client = new OpenAPIClientAxios({
    definition: definition as OpenAPIV3.Document,
    withServer: { url: import.meta.env.VITE_SERVICES_URL },
});

export const api = client.initSync<Client>();
